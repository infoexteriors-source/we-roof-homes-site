/**
 * The two pickers on the Add-a-lead form: offers (Tegora OS offer registry)
 * and posted content cards (Content HQ board). Both best effort: when either
 * system cannot be reached the list is empty and the page still works.
 *
 * Copied from Tegora Console src/pickers.ts (2026-11-08). Needs TOS +
 * CONSOLE_TOKEN (offers; We Roof has both, cloudflare.config.ts) and CHQ +
 * CHQ_TOKEN (cards). We Roof has no Content HQ binding, so contentCards is
 * always [] here until one is added.
 */

export interface Offer { id: string; name: string; price: number | null; billing: string }
export interface ContentCard { id: string; title: string; platform: string; postedAt: string | null }

interface PickerEnv {
  CLIENT_ID: string;
  TOS?: Fetcher; CONSOLE_TOKEN?: string;
  CHQ?: Fetcher; CHQ_TOKEN?: string;
}

/** A fetch that gives up quietly: the page must never wait on a registry. */
async function quiet<T>(work: () => Promise<T>, fallback: T, ms = 2500): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<T>((resolve) => { timer = setTimeout(() => resolve(fallback), ms); });
  try { return await Promise.race([work(), timeout]); }
  catch { return fallback; }
  finally { if (timer) clearTimeout(timer); }
}

/** Live offers from Tegora OS: GET /api/offers?client=<id> with this console's CONSOLE_TOKEN. */
export function listOffers(env: PickerEnv): Promise<Offer[]> {
  if (!env.TOS || !env.CONSOLE_TOKEN) return Promise.resolve([]);
  const tos = env.TOS, token = env.CONSOLE_TOKEN;
  return quiet(async () => {
    const r = await tos.fetch(`https://tegora-os.internal/api/offers?client=${encodeURIComponent(env.CLIENT_ID)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!r.ok) return [];
    const body = (await r.json()) as { offers?: { id?: unknown; name?: unknown; status?: unknown; price?: unknown; billing?: unknown }[] };
    return (body.offers || [])
      .filter((o) => typeof o.id === "string" && o.id && (o.status === undefined || o.status === "live"))
      .map((o) => ({
        id: String(o.id), name: String(o.name || o.id),
        // Price as the registry states it (null = no page states one); billing one_time | monthly | free.
        price: typeof o.price === "number" && Number.isFinite(o.price) ? o.price : null,
        billing: typeof o.billing === "string" ? o.billing : "one_time",
      }));
  }, []);
}

/** Posted cards from this client's Content HQ board, newest first. */
export function listContentCards(env: PickerEnv): Promise<ContentCard[]> {
  if (!env.CHQ || !env.CHQ_TOKEN) return Promise.resolve([]);
  const chq = env.CHQ, token = env.CHQ_TOKEN;
  return quiet(async () => {
    const r = await chq.fetch(`https://content-hq.internal/api/console/board?client=${encodeURIComponent(env.CLIENT_ID)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!r.ok) return [];
    const body = (await r.json()) as { items?: Record<string, unknown>[] };
    return (body.items || [])
      .filter((it) => it.status === "posted" && typeof it.id === "string")
      .map((it) => ({
        id: String(it.id), title: String(it.title || "Untitled").slice(0, 160),
        platform: String(it.platform || ""),
        postedAt: (it.posted_at as string) || (it.target_date as string) || null,
      }))
      .sort((a, b) => String(b.postedAt || "").localeCompare(String(a.postedAt || "")));
  }, []);
}
