/**
 * /api/reviews: We Roof's Google reviews with the reply Tegora drafted, shown on
 * the console at /os/reviews. The drafts live in Tegora OS (D1 gbp_review_drafts,
 * written by the daily Google profile job); this route is a thin signed-in proxy
 * over the TOS service binding, with this site's own key, which only ever opens
 * We Roof's reviews.
 *
 * FAILS CLOSED, like Questions: no verified sign-in on the ALLOWED list, no reviews.
 *
 * Who may post a reply: Eric and the office (owner side), and Tegora staff.
 * Tegora posting here is on Andrew's instruction of 2026-12-12 ("I can post too").
 * A reply is public and speaks as the business, so Tegora still only posts what
 * Eric would say. Tegora OS itself does not check this; this file is the gate.
 */
import type { Env } from "./env";
import { accessEmail } from "./access";
import { ALLOWED, CLIENT } from "./questions";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function handleReviews(env: Env, request: Request): Promise<Response> {
  const email = await accessEmail(request, ALLOWED);
  if (!email) return json({ error: "signin_required" }, 401);
  if (!env.TOS || !env.CONSOLE_TOKEN) return json({ error: "not_configured" }, 503);
  if (request.method !== "GET" && request.method !== "POST") return json({ error: "method not allowed" }, 405);

  const init: RequestInit = { method: request.method, headers: { Authorization: `Bearer ${env.CONSOLE_TOKEN}`, "Content-Type": "application/json" } };
  if (request.method === "POST") {
    const body = (await request.json().catch(() => ({}))) as { id?: string; action?: string; comment?: string };
    const action = String(body.action || "save");
    if (!["save", "post", "skip"].includes(action)) return json({ error: "unknown action" }, 400);
    // Who acted comes from the sign-in, never from the form.
    init.body = JSON.stringify({ id: String(body.id || ""), action, comment: String(body.comment || "").slice(0, 4000), by: email });
  }
  try {
    const r = await env.TOS.fetch(`https://tegora-os.internal/api/console/reviews?client=${CLIENT}`, init);
    return new Response(await r.text(), { status: r.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch {
    return json({ error: "upstream" }, 502);
  }
}
