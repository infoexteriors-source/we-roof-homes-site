/**
 * Fast reads of the first-party page-view counters (stats:<kind>:<day>[:<what>]).
 *
 * Shared by every client site's /api/updates-stats (canonical copy:
 * ~/.claude/skills/client-updates-page/console/shared/counters.ts; copy, don't edit
 * the copies). Two things make it fast:
 *
 *  1. Counts ride in key metadata ({ n }), written by bumpCounter(). A KV list
 *     returns up to 1,000 keys WITH their metadata in one call, so reading a
 *     period is a handful of list calls instead of one get per key. A Worker
 *     only runs ~6 KV reads at once, so 500 gets took 13 seconds.
 *  2. Only the keys inside the requested period are listed (per-day prefixes for
 *     short periods, per-month for long ones), and every list follows its cursor,
 *     so a site with more than 1,000 counters is no longer silently cut off.
 *
 * Keys written before metadata existed are read with a get and rewritten with
 * metadata after the response (up to 100 per request), so they heal over the first few reads. A site
 * with thousands of old keys should wrap the KV in a bulk-get reader first (see
 * JB Athletics' healingKV in src/console/updatesStats.ts).
 */

type KV = {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, opts?: { expirationTtl?: number; expiration?: number; metadata?: unknown }): Promise<void>;
  list(opts: { prefix: string; limit?: number; cursor?: string }): Promise<{
    keys: { name: string; expiration?: number; metadata?: unknown }[];
    list_complete: boolean;
    cursor?: string;
  }>;
};

const TTL = 60 * 60 * 24 * 400; // keep 400 days, then age out
const HEAL_PER_REQUEST = 100;

/** Increment a counter, keeping its count in metadata so lists can read it. */
export async function bumpCounter(kv: KV, key: string): Promise<void> {
  const n = (parseInt((await kv.get(key)) || "0", 10) || 0) + 1;
  await kv.put(key, String(n), { expirationTtl: TTL, metadata: { n } });
}

async function listAll(kv: KV, prefix: string) {
  const out: { name: string; expiration?: number; metadata?: unknown }[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < 200; page++) {
    const r = await kv.list({ prefix, limit: 1000, cursor });
    out.push(...r.keys);
    if (r.list_complete || !r.cursor) break;
    cursor = r.cursor;
  }
  return out;
}

/** Day strings from..to inclusive (YYYY-MM-DD). */
function daysBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let t = Date.parse(from + "T12:00:00Z"); t <= Date.parse(to + "T12:00:00Z"); t += 86_400_000) out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}

/** The fewest prefixes that cover from..to for one kind. */
export function prefixesFor(kind: string, from: string, to: string): string[] {
  const days = daysBetween(from, to);
  if (days.length <= 10) return days.map((d) => `stats:${kind}:${d}`);
  return [...new Set(days.map((d) => d.slice(0, 7)))].map((m) => `stats:${kind}:${m}`);
}

/** Run fns with at most `n` in flight (KV allows ~6 concurrent reads per request). */
async function pool<T>(items: T[], n: number, fn: (x: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) await fn(items[i++]); }));
}

export type CounterRead = {
  /** [key name, count] for every counter inside from..to (kinds: day, call, path, ref). */
  entries: [string, number][];
  /** First day any page view was recorded, across all time (null = none yet). */
  firstDay: string | null;
  /** Old counters read with a get this time (they carry metadata from now on). */
  healed: number;
};

/**
 * Every counter of the given kinds inside from..to, plus the first recorded day.
 * `waitUntil` lets healed keys be rewritten after the response is sent.
 */
export async function readCounters(
  kv: KV,
  from: string,
  to: string,
  { kinds = ["day", "call", "path", "ref"], waitUntil }: { kinds?: string[]; waitUntil?: (p: Promise<unknown>) => void } = {},
): Promise<CounterRead> {
  const inRange = (name: string) => { const d = name.split(":")[2] || ""; return d >= from && d <= to; };
  const lists = await Promise.all(kinds.map((k) =>
    // Day keys are one per day, so list them whole: that also gives firstDay.
    k === "day" ? listAll(kv, "stats:day:") : Promise.all(prefixesFor(k, from, to).map((p) => listAll(kv, p))).then((x) => x.flat()),
  ));
  const keys = lists.flat();
  const dayKeys = lists[kinds.indexOf("day")] || [];
  const firstDay = dayKeys.map((k) => k.name.slice(10)).sort()[0] || null;

  const entries: [string, number][] = [];
  const legacy: typeof keys = [];
  for (const k of keys) {
    if (!inRange(k.name)) continue;
    const n = (k.metadata as { n?: unknown } | undefined)?.n;
    if (typeof n === "number") entries.push([k.name, n]);
    else legacy.push(k);
  }
  // Old keys: read now (bulk where the KV wrapper supports it), but rewrite them
  // with metadata only AFTER the answer is sent, two at a time. A Worker has ~6
  // KV connections; 300 rewrites in the request queued everything else behind
  // them (13 s on JB's first load). At most HEAL_PER_REQUEST per request, since
  // background work is cut off ~30 s after the response.
  const toHeal: { name: string; n: number; expiration?: number }[] = [];
  await pool(legacy, 6, async (k) => {
    const n = parseInt((await kv.get(k.name)) || "0", 10) || 0;
    entries.push([k.name, n]);
    toHeal.push({ name: k.name, n, expiration: k.expiration });
  });
  if (toHeal.length) {
    const heal = () => pool(toHeal.slice(0, HEAL_PER_REQUEST), 2, async (k) => {
      // Keep the original expiry.
      const opts = k.expiration ? { expiration: k.expiration, metadata: { n: k.n } } : { expirationTtl: TTL, metadata: { n: k.n } };
      await kv.put(k.name, String(k.n), opts).catch(() => {});
    });
    if (waitUntil) waitUntil(heal()); else await heal();
  }
  return { entries, firstDay, healed: legacy.length };
}
