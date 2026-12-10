/**
 * GET /api/rankings — the Rankings tab on K&E's console.
 *
 * Scores, plan and evidence come from Tegora OS's audit engine over the TOS
 * service binding, with this site's own CONSOLE_TOKEN (it only ever opens K&E's
 * rankings). The tracked searches come from this Worker's own KV
 * (rankings:latest, written monthly by seo-rankings-publisher), so the table
 * here and the one on Results can never disagree.
 *
 * FAILS CLOSED, like /api/leads: no verified Access session, no data. The page
 * renders its "sign in" state from the 403.
 */
import { hasServiceToken, verifyAccess } from "./accessAuth";
import type { Env } from "./env";

const CLIENT = "weroof"; // Tegora OS slug

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

type Kw = { keyword: string; position: number | null; previous: number | null; mapsPack?: boolean };
type Published = { checkedAt?: string; nextCheckAt?: string; depth?: number; status?: string; keywords?: Kw[] };

export async function handleRankings(env: Env, request: Request): Promise<Response> {
  if (!(hasServiceToken(env, request) || (await verifyAccess(env, request)) !== null)) {
    return json({ error: "sign_in_required" }, 403);
  }
  if (!env.TOS || !env.CONSOLE_TOKEN) return json({ error: "not_configured" }, 503);

  // ?grid=<history id>: one saved heatmap picture (SVG) from Tegora OS, behind the same sign-in.
  const gridId = new URL(request.url).searchParams.get("grid");
  if (gridId) {
    try {
      const g = await env.TOS.fetch(`https://tegora-os.internal/api/console/rankings?client=${CLIENT}&grid=${encodeURIComponent(gridId)}`, {
        headers: { Authorization: `Bearer ${env.CONSOLE_TOKEN}` },
      });
      if (!g.ok) return json({ error: "not_found" }, g.status === 404 ? 404 : 502);
      return new Response(g.body, { headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff" } });
    } catch {
      return json({ error: "upstream" }, 502);
    }
  }

  let view: Record<string, unknown>;
  try {
    const r = await env.TOS.fetch(`https://tegora-os.internal/api/console/rankings?client=${CLIENT}`, {
      headers: { Authorization: `Bearer ${env.CONSOLE_TOKEN}` },
    });
    if (!r.ok) return json({ error: "upstream", status: r.status }, 502);
    view = (await r.json()) as Record<string, unknown>;
  } catch {
    return json({ error: "upstream" }, 502);
  }

  let published: Published | null = null;
  try {
    const raw = await env.STORE.get("rankings:latest");
    published = raw ? (JSON.parse(raw) as Published) : null;
  } catch {
    published = null;
  }
  if (published && published.status === "verified" && Array.isArray(published.keywords)) {
    // Which searches the audit's map-pack grid checked, and whether K&E made the top 3.
    const grid = view.mapsGrid as { keywords?: string[]; top3Share?: number } | null | undefined;
    const gridSet = new Set((grid?.keywords || []).map((k) => k.toLowerCase()));
    view.searches = {
      checkedAt: published.checkedAt || null,
      nextCheckAt: published.nextCheckAt || null,
      depth: published.depth || 40,
      rows: published.keywords.map((k) => ({
        q: k.keyword,
        spot: k.position,
        d: k.position != null && k.previous != null ? k.previous - k.position : null,
        // Only answered for searches the grid actually checked; otherwise unknown.
        maps: gridSet.has(k.keyword.toLowerCase()) ? (grid?.top3Share ?? 0) > 0 ? null : false : null,
      })),
    };
  }
  // mapsGrid passes through: the Rankings heatmap draws from its points.
  // Each saved heatmap gets a picture link through this proxy (the demo ships static ones).
  const hist = (view.mapsGrid as { history?: Array<{ id?: string; image?: string }> } | null | undefined)?.history;
  if (Array.isArray(hist)) for (const h of hist) if (h && h.id && !h.image) h.image = `/api/rankings?grid=${encodeURIComponent(h.id)}`;
  return json(view);
}
