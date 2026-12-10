/**
 * GET /api/goals — the Goals tab on this client's console (/os/goals): their
 * objectives and key results, read from Tegora OS over the TOS service binding
 * with this site's own key (it only ever opens this client's goals).
 * FAILS CLOSED: no verified Access session, no data.
 */
import { verifyAccess } from "./accessAuth";
import type { Env } from "./env";

const CLIENT = "weroof"; // Tegora OS slug
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function handleGoals(env: Env, request: Request): Promise<Response> {
  if (!(await verifyAccess(env, request))) return json({ error: "sign_in_required" }, 403);
  const key = env.CONSOLE_TOKEN;
  if (!env.TOS || !key) return json({ error: "not_configured" }, 503);
  try {
    const r = await env.TOS.fetch(`https://tegora-os.internal/api/console/goals?client=${CLIENT}`, { headers: { Authorization: `Bearer ${key}` } });
    if (!r.ok) return json({ error: "upstream", status: r.status }, 502);
    return json(await r.json());
  } catch {
    return json({ error: "upstream" }, 502);
  }
}
