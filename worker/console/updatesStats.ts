import type { Env } from "./env";
import { readCounters } from "./counters";
import { listLeads } from "./leadsDb";
import { localDate, localMidnight, nextDay, prevDay, zoneOf } from "./tz";

/**
 * GET /api/updates-stats — the numbers behind /updates/results.
 *
 * Reference implementation. Copy into the client's src/ and adjust the KV
 * binding name if theirs differs.
 *
 * Read-only and cached: the page has one reader, and KV list calls are billed.
 * Everything here is counted first-party — no cookies, no third party.
 */

// 1 hour, not 15 minutes. These numbers move once a day at most, and the
// Analytics GraphQL budget is per ACCOUNT across every client console — a
// short TTL multiplied by nine range buttons is what drained it.
// One minute: a new lead shows on Results almost at once, not up to an hour later.
/** The edge keeps a copy for a day, but it is only served as current for
 *  FRESH_SECONDS: an older copy is shown at once and rebuilt in the background,
 *  and the page fetches again a moment later to pick up the new numbers. */
const CACHE_SECONDS = 86_400;
const FRESH_SECONDS = 120;

/** Bump whenever the response shape changes. The edge cache is keyed by URL,
 *  so without this a deploy keeps serving the previous shape for up to
 *  CACHE_SECONDS. The page requests ?v= with the same number for the browser
 *  cache, which has the same problem. */
// 8 (2026-10-10): added calls, taps on the phone number.
// Bumped to 9 on 2026-11-04: referrer panel gained otherReferrers + directViews.
const SHAPE_VERSION = 9;

/** First day phone taps were counted; earlier days are null, never 0. */
const CALLS_SINCE = "2026-10-15";  // We Roof Homes launch day; calls counted from the Twilio line + phone taps

/** weroofhomes.com cut over to this site on 15 October 2026. Counts before
 *  that are preview-URL traffic from building the site (ours, not Eric's), and
 *  including them makes the site look busier than it is. */
const LIVE_SINCE = "2026-10-15";

/** Views per visit used to estimate people from page views. Deliberately
 *  conservative: over-estimating visitors understates conversion, which is the
 *  safer direction to be wrong in when reporting to a client. */
const VIEWS_PER_VISIT = 2.2;

interface Stats {
  since: string;
  until: string;
  daysLive: number;
  views: number;
  visitors: number;
  visitorsLabel: string;
  estimated: boolean;
  liveSince: string;
  /** False when nothing is counting views on this site yet. */
  trafficConnected: boolean;
  leads: number;
  conversionLabel: string;
  /** Quote requests in range that became real booked work (a Job in Jobber). */
  customers: number;
  /** Share of this range's quote requests that became customers. */
  customerRateLabel: string;
  /** False when Jobber wouldn't tell us. The page shows "—", never a zero that
   *  would read as "nobody booked". */
  customersConnected: boolean;
  busiestDay: string | null;
  topPages: { path: string; views: number }[];
  topReferrers: { host: string; views: number }[];
  /** Referred views past the top six, so the panel's rows still add to `views`. */
  otherReferrers: number;
  /** Views the browser sent no Referer for: a typed address, a bookmark, or a
   *  tap from an app or an email. Its own row on the panel, because dropping
   *  it made the table account for a handful of views out of hundreds. */
  directViews: number;
  /** Quote requests Jobber holds but could not date — real, but not
   *  attributable to a day, so excluded from range counts and said so. */
  leadsUndated: number;
  /** Plain-English reason visits aren't connected, or null when they are. */
  trafficNote: string | null;
  /** Set when the pages/referrers panels cover a shorter window than the range
   *  asked for, because Cloudflare keeps that detail for less time. */
  detailSince: string | null;
  /** False if Jobber couldn't be reached; the page says so instead of 0. */
  leadsConnected: boolean;
  daily: { date: string; views: number | null; leads: number }[];
  countingSince: string | null;
  rankings: unknown | null;
  /** Taps on the phone number in the range (intent, not connected calls).
   *  null when the whole range is before CALLS_SINCE. */
  calls: number | null;
  callsSince: string;
  callsByDay: { date: string; calls: number | null }[];
}

/** The page is a live report: browsers must always ask again. Only the
 *  edge cache (keyed by SHAPE_VERSION and range) holds a copy. A browser copy
 *  once kept showing "being verified" after rankings were published. */
function noStore(r: Response): Response {
  const h = new Headers(r.headers);
  h.set("Cache-Control", "no-store");
  return new Response(r.body, { status: r.status, headers: h });
}

/** How old the numbers are, so the page knows to fetch again once a rebuild lands. */
function withAge(r: Response, ageS: number): Response {
  const h = new Headers(r.headers);
  h.set("X-Stats-Age", String(ageS));
  h.set("Access-Control-Expose-Headers", "X-Stats-Age");
  return new Response(r.body, { status: r.status, headers: h });
}

function json(body: unknown, status = 200, cache = false): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...(cache ? { "Cache-Control": `public, max-age=${CACHE_SECONDS}`, "X-Built-At": String(Date.now()) } : {}),
    },
  });
}

/** "single figures a day" reads more honestly than "7.3 average" on a tiny
 *  sample. See references/metrics.md. */
function visitorLabel(v: number, days: number): string {
  if (v === 0) return "0";
  const perDay = v / Math.max(days, 1);
  if (perDay < 10) return "Low";
  return String(Math.round(v));
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const todayISO = () => new Date().toISOString().slice(0, 10);

/** Clamp a requested range to something real: never before go-live, never
 *  after today, and never backwards. */
function range(url: URL): { from: string; to: string; tz: string } {
  // Days are the viewer's local days (?tz=), not UTC: see tz.ts.
  const tz = zoneOf(url, "America/New_York");
  const todayISO = () => localDate(Date.now(), tz);
  const q = (k: string) => {
    const v = url.searchParams.get(k) || "";
    return DATE_RE.test(v) ? v : "";
  };
  let from = q("from") || LIVE_SINCE;
  let to = q("to") || todayISO();
  if (from < LIVE_SINCE) from = LIVE_SINCE;
  if (to > todayISO()) to = todayISO();
  if (from > to) [from, to] = [to, from];
  return { from, to, tz };
}

// ---------------------------------------------------------------------------
// Readers. None depends on another, so the handler runs them all at once: the
// slowest source sets the wait, not the sum of every source in turn.
// ---------------------------------------------------------------------------

/** Rewrites of old counters allowed per request (see healingKV). */
const HEAL_PER_REQUEST = 300;

/**
 * The KV handed to readCounters (counters.ts). Counters written before their
 * count rode in metadata are read there with one get each, then rewritten. A
 * Worker may make only 1,000 KV operations per request, and bots probing
 * made-up addresses left some sites with 2,000+ such keys. So this answers
 * those gets from bulk reads (100 keys per operation) and caps the rewrites
 * per request; the rest heal on later loads. The numbers are complete either way.
 */
function healingKV(kv: KVNamespace) {
  const old: string[] = [];
  let values: Promise<Map<string, string | null>> | null = null;
  let puts = 0;
  return {
    async list(opts: { prefix: string; limit?: number; cursor?: string }) {
      const r = await kv.list<{ n?: unknown }>(opts);
      for (const k of r.keys) if (typeof k.metadata?.n !== "number") old.push(k.name);
      return r;
    },
    async get(key: string): Promise<string | null> {
      // readCounters finishes every list before its first get, so `old` is complete.
      values ??= bulkGet(kv, old);
      const m = await values;
      return m.has(key) ? m.get(key) ?? null : kv.get(key);
    },
    put(key: string, value: string, opts?: KVNamespacePutOptions): Promise<void> {
      return puts++ < HEAL_PER_REQUEST ? kv.put(key, value, opts) : Promise.resolve();
    },
  };
}

/** Values for many keys, 100 per KV operation. */
async function bulkGet(kv: KVNamespace, keys: string[]): Promise<Map<string, string | null>> {
  const out = new Map<string, string | null>();
  const batches: string[][] = [];
  for (let i = 0; i < keys.length; i += 100) batches.push(keys.slice(i, i + 100));
  for (const m of await Promise.all(batches.map((b) => kv.get(b, "text")))) m.forEach((v, k) => out.set(k, v));
  return out;
}

/** Phone taps per day in from..to, from calls:day:<date> (see calls.ts). One key
 *  a day, so the whole prefix is a short list. The count rides in metadata, as
 *  in counters.ts; older keys are read in bulk and rewritten with it. */
async function readCallDays(
  kv: KVNamespace, from: string, to: string, waitUntil?: (p: Promise<unknown>) => void,
): Promise<Map<string, number>> {
  const P = "calls:day:";
  const days = new Map<string, number>();
  const old: { name: string; expiration?: number }[] = [];
  let cursor: string | undefined;
  do {
    const r = await kv.list<{ n?: unknown }>({ prefix: P, cursor });
    for (const k of r.keys) {
      const d = k.name.slice(P.length);
      if (d < from || d > to) continue;
      const n = k.metadata?.n;
      if (typeof n === "number") days.set(d, n);
      else old.push(k);
    }
    cursor = r.list_complete ? undefined : r.cursor;
  } while (cursor);
  if (old.length) {
    const values = await bulkGet(kv, old.map((k) => k.name));
    const heal = old.map((k) => {
      const n = Number(values.get(k.name)) || 0;
      days.set(k.name.slice(P.length), n);
      const opts = k.expiration ? { expiration: k.expiration, metadata: { n } } : { expirationTtl: 60 * 60 * 24 * 400, metadata: { n } };
      return kv.put(k.name, String(n), opts).catch(() => {});
    });
    if (waitUntil) waitUntil(Promise.all(heal));
    else await Promise.all(heal);
  }
  return days;
}

type RumRead = {
  byDay?: { count: number; sum?: { visits?: number }; dimensions?: { date?: string } }[];
  byPath?: { count: number; dimensions?: { requestPath?: string } }[];
  byRef?: { count: number; dimensions?: { refererHost?: string } }[];
  trafficNote: string | null;
  detailSince: string | null;
};

/** Real visits, from Cloudflare Web Analytics (the bot-free browser beacon).
 *  `trafficNote` says why visits aren't showing, in words — never the token.
 *  Without it a bad token, a missing permission and a wrong site tag all look
 *  identical. */
async function readRum(env: Env, from: string, to: string, tz: string): Promise<RumRead> {
  if (!env.CF_ANALYTICS_API_TOKEN) return { trafficNote: "No analytics token set.", detailSince: null };
  if (!env.CF_ACCOUNT_ID || !env.CF_RUM_SITE_TAG) return { trafficNote: "Account ID or site tag missing.", detailSince: null };
  const RUM_DETAIL_DAYS = 60;
  const earliestDetail = new Date(Date.now() - RUM_DETAIL_DAYS * 86_400_000)
    .toISOString().slice(0, 10);
  const detailFrom = from < earliestDetail ? earliestDetail : from;

  // Three groupings in one request: by day for the chart, and by path and
  // referrer for the two panels. On a Pages-hosted site there is no Worker in
  // front of the pages to count them in KV the way a Worker-served site does,
  // so those panels would otherwise always read "nothing recorded". The RUM
  // beacon already collects all of it.
  const q = `query($acct: string!, $tag: string!, $from: Time!, $dFrom: Time!, $to: Time!) {
    viewer { accounts(filter: { accountTag: $acct }) {
      byDay: rumPageloadEventsAdaptiveGroups(limit: 1000,
        filter: { siteTag: $tag, datetime_geq: $from, datetime_lt: $to, AND: [{ requestPath_notlike: "/os%" }, { requestPath_notlike: "/updates%" }, { requestPath_notlike: "/api%" }] }) {
        count sum { visits } dimensions { date }
      }
      byPath: rumPageloadEventsAdaptiveGroups(limit: 20, orderBy: [count_DESC],
        filter: { siteTag: $tag, datetime_geq: $dFrom, datetime_lt: $to }) {
        count dimensions { requestPath }
      }
      byRef: rumPageloadEventsAdaptiveGroups(limit: 20, orderBy: [count_DESC],
        filter: { siteTag: $tag, datetime_geq: $dFrom, datetime_lt: $to }) {
        count dimensions { refererHost }
      }
    } } }`;
  try {
    const r = await fetch("https://api.cloudflare.com/client/v4/graphql", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.CF_ANALYTICS_API_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query: q, variables: {
        acct: env.CF_ACCOUNT_ID, tag: env.CF_RUM_SITE_TAG,
        from: localMidnight(from, tz),
        // Cloudflare keeps the per-path/per-referrer detail for a shorter
        // window than the daily rollup. Asking one day too far back returns
        // NOTHING for those groups while the day counts still work — so the
        // panels read "nothing recorded" on exactly the default range and
        // nowhere else. Clamp the detail query to its own window.
        dFrom: localMidnight(detailFrom, tz),
        to: localMidnight(nextDay(to), tz),
      } }),
    });
    const j = (await r.json()) as {
      data?: { viewer?: { accounts?: Omit<RumRead, "trafficNote" | "detailSince">[] } };
      errors?: { message?: string }[];
    };
    const acct0 = j.data?.viewer?.accounts?.[0];
    let trafficNote: string | null = null;
    if (!r.ok || j.errors?.length) {
      const m = j.errors?.[0]?.message || `HTTP ${r.status}`;
      trafficNote = /rate limiter|budget/i.test(m)
        ? "Cloudflare's analytics limit was reached. Your visit counts are safe — this page will show them again shortly."
        : `Cloudflare said: ${m}`;
    }
    else if (!acct0?.byDay) trafficNote = "Cloudflare returned no visit data for this site tag.";
    return { ...acct0, trafficNote, detailSince: detailFrom !== from ? detailFrom : null };
  } catch (e) {
    return { trafficNote: `Couldn't reach Cloudflare analytics: ${(e as Error).message}`, detailSince: null };
  }
}

type LeadRead = {
  byDay: Map<string, number>;
  /** Requests that can't be put on a day (Jobber only). */
  undated: number;
  connected: boolean;
  customers: number;
  customersConnected: boolean;
};

// Inspection requests come from We Roof Homes' own leads database (D1 weroof-leads), written
// by the weroof-leads intake Worker (every website form). "Customers" are the ones Eric marks Won on his Leads tab,
// counted on the day the request came in so both numbers describe the same
// people. (K&E read these from Jobber; We Roof Homes' CRM is JobNimbus, but the console's own Won/Lost marks are the record here, so D1 is the record.)
async function readLeads(env: Env, from: string, to: string, tz: string): Promise<LeadRead> {
  const out: LeadRead = { byDay: new Map(), undated: 0, connected: false, customers: 0, customersConnected: false };
  try {
    // A day of slack each side, then counted by LOCAL day below.
    const rows = await listLeads(env, { from: prevDay(from), to: nextDay(to), limit: 1000 });
    out.connected = true;
    out.customersConnected = true;
    for (const row of rows) {
      // Leads made from a phone call (Calls tab) are not form fills: the Results
      // split says "used the form", and the call is already counted as a call.
      if (row.source === "Phone call") continue;
      const d = localDate(String(row.receivedAt || ""), tz);
      if (DATE_RE.test(d) && d >= from && d <= to) {
        out.byDay.set(d, (out.byDay.get(d) || 0) + 1);
        if (row.status === "won") out.customers++;
      }
    }
  } catch {
    out.connected = false;
  }
  return out;
}

async function readRankings(env: Env): Promise<unknown | null> {
  try {
    const raw = await env.STORE.get("rankings:latest");
    return raw ? JSON.parse(raw) : null;
  } catch {
    // A malformed snapshot must never take the Results page down with it.
    return null;
  }
}

export async function handleUpdatesStats(env: Env, request: Request, ctx?: ExecutionContext, force = false): Promise<Response> {
  const { from, to, tz } = range(new URL(request.url));
  const cache = caches.default;
  // The range has to be in the cache key, or every range serves the first one.
  const key = new Request(`https://stats.local/v${SHAPE_VERSION}/api/updates-stats?ttl=60&from=${from}&to=${to}&tz=${encodeURIComponent(tz)}`);
  const hit = force ? undefined : await cache.match(key);
  if (hit) {
    const ageS = Math.round((Date.now() - (Number(hit.headers.get("X-Built-At")) || 0)) / 1000);
    if (ageS > FRESH_SECONDS && ctx) ctx.waitUntil(handleUpdatesStats(env, request, ctx, true).catch(() => undefined));
    // Rankings are published on their own schedule and must not wait out the
    // stats cache (the edge kept one for 4 hours, not 15 minutes), so the
    // snapshot is always read fresh on top of the cached numbers.
    const body = (await hit.json()) as Record<string, unknown>;
    try {
      const raw = await env.STORE.get("rankings:latest");
      body.rankings = raw ? JSON.parse(raw) : null;
    } catch {
      // keep whatever was cached
    }
    return withAge(noStore(json(body)), ageS);
  }

  // NB: `request:` keys in STORE are the client's CHANGE REQUESTS from the
  // /updates box, not customer leads, so they are never counted as leads.
  const waitUntil = ctx ? (p: Promise<unknown>) => ctx.waitUntil(p) : undefined;
  const [counters, rum, lead, callDays, rankings] = await Promise.all([
    // Only this period's visit counters, counts read from list metadata (counters.ts).
    readCounters(healingKV(env.STORE), from, to, { kinds: ["day", "path", "ref"], waitUntil }),
    readRum(env, from, to, tz),
    readLeads(env, from, to, tz),
    to >= CALLS_SINCE ? readCallDays(env.STORE, from, to, waitUntil) : new Map<string, number>(),
    readRankings(env),
  ]);

  const days = new Map<string, number>();
  const paths = new Map<string, number>();
  const refs = new Map<string, number>();
  // readCounters returns only keys inside from..to.
  for (const [name, count] of counters.entries) {
    const parts = name.split(":");
    if (parts[1] === "day") days.set(parts[2], count);
    else if (parts[1] === "path") {
      const p = parts.slice(3).join(":");
      paths.set(p, (paths.get(p) || 0) + count);
    }
    else if (parts[1] === "ref") refs.set(parts[3], (refs.get(parts[3]) || 0) + count);
  }

  // Cloudflare's visits fill in only where the first-party counter has nothing:
  // a Worker-served site counts its own views, and those are the more accurate.
  let realVisits: number | null = null;
  let rumConnected = false;
  const { trafficNote, detailSince } = rum;
  if (rum.byPath && paths.size === 0) {
    for (const g of rum.byPath) {
      const pth = g.dimensions?.requestPath;
      // The console is ours, not their content. /updates is its old path,
      // which still 301s and still shows up in the beacon's data.
      if (!pth || pth.startsWith("/os") || pth.startsWith("/updates")) continue;
      paths.set(pth, (paths.get(pth) || 0) + (g.count || 0));
    }
  }
  if (rum.byRef && refs.size === 0) {
    for (const g of rum.byRef) {
      const h = g.dimensions?.refererHost;
      // Drop empties (direct traffic) and the site linking to itself.
      if (!h || h === "" || h.endsWith("weroofhomes.com")) continue;
      refs.set(h, (refs.get(h) || 0) + (g.count || 0));
    }
  }
  if (rum.byDay) {
    rumConnected = true;
    realVisits = 0;
    for (const g of rum.byDay) {
      const d = String(g.dimensions?.date || "");
      if (!DATE_RE.test(d)) continue;
      days.set(d, (days.get(d) || 0) + (g.count || 0));
      realVisits += g.sum?.visits || 0;
    }
  }

  const since = from;
  const until = to;
  const daysLive = Math.max(
    1,
    Math.round((Date.parse(until) - Date.parse(since)) / 86_400_000) + 1
  );

  const views = [...days.values()].reduce((a, b) => a + b, 0);

  // No bot/human split. The recorder drops user-agents that name themselves as
  // crawlers and cannot catch the ones that don't, so any split would be a
  // guess presented as a measurement. Cloudflare's own dashboard does this
  // properly — see the note rendered on the page.
  const visitors = realVisits !== null ? realVisits : Math.round(views / VIEWS_PER_VISIT);
  const { byDay: leadsByDay, undated: leadsUndated, connected: leadsConnected, customers, customersConnected } = lead;
  const leads = [...leadsByDay.values()].reduce((a, b) => a + b, 0);

  // First measured day: the counter's first day ever, or the first day
  // Cloudflare's analytics has in this range, whichever is earlier.
  const allDays = [...(counters.firstDay ? [counters.firstDay] : []), ...days.keys()].sort();
  const countingSince = allDays[0] || null;
  const daily: Stats["daily"] = [];
  for (let t = Date.parse(from); t <= Date.parse(to); t += 86_400_000) {
    const d = new Date(t).toISOString().slice(0, 10);
    const measured = countingSince !== null && d >= countingSince;
    daily.push({ date: d, views: measured ? days.get(d) || 0 : null, leads: leadsByDay.get(d) || 0 });
  }

  const callsByDay = daily.map(({ date }) => ({ date, calls: date >= CALLS_SINCE ? callDays.get(date) || 0 : null }));
  const calls = to < CALLS_SINCE ? null : [...callDays.values()].reduce((a, b) => a + b, 0);

  const busiest = [...days.entries()].sort((a, b) => b[1] - a[1])[0];

  const top = (m: Map<string, number>, n: number) =>
    [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);

  const stats: Stats = {
    since,
    until,
    daysLive,
    views,
    visitors,
    visitorsLabel: visitorLabel(visitors, daysLive),
    estimated: realVisits === null,
    liveSince: LIVE_SINCE,
    // No stats keys at all means no counter is running — say so rather than
    // showing a zero that looks like nobody visited.
    trafficConnected: rumConnected || counters.firstDay !== null,
    leads,
    conversionLabel:
      visitors > 0 && leads > 0
        ? `${((leads / visitors) * 100).toFixed(1)}%`
        : leads > 0
          ? "—"
          : "0%",
    customers,
    customersConnected,
    customerRateLabel:
      !customersConnected
        ? "—"
        : leads > 0
          ? `${Math.round((customers / leads) * 100)}%`
          : "—",
    busiestDay: busiest ? busiest[0] : null,
    topPages: top(paths, 8).map(([path, v]) => ({ path, views: v })),
    topReferrers: top(refs, 6).map(([host, v]) => ({ host, views: v })),
    otherReferrers: Math.max(0, [...refs.values()].reduce((a, b) => a + b, 0) - top(refs, 6).reduce((a, [, v]) => a + v, 0)),
    directViews: Math.max(0, views - [...refs.values()].reduce((a, b) => a + b, 0)),
    leadsUndated,
    trafficNote,
    detailSince,
    leadsConnected,
    daily,
    countingSince,
    rankings,
    calls,
    callsSince: CALLS_SINCE,
    callsByDay,
  };

  const res = json(stats, 200, leadsConnected);
  if (leadsConnected) await cache.put(key, res.clone());
  return noStore(res);
}
