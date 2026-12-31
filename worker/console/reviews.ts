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
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(body.action || "save");
    const ACTIONS = ["save", "post", "skip", "match", "unmatch", "asked", "past_preview", "past_commit", "past_delete"];
    if (!ACTIONS.includes(action)) return json({ error: "unknown action" }, 400);
    const s = (v: unknown, n: number) => String(v ?? "").slice(0, n);
    // Who acted comes from the sign-in, never from the form. match/unmatch = "They reviewed";
    // asked = a review ask was opened or sent; past_* = uploaded past customers (kept out of every sales number).
    init.body = JSON.stringify({
      id: s(body.id, 200), action, comment: s(body.comment, 4000), by: email,
      leadId: s(body.leadId, 160), personId: s(body.personId || body.leadId, 160),
      personKind: body.personKind === "past" ? "past" : "won",
      reviewId: body.reviewId ? s(body.reviewId, 200) : null,
      via: body.via === "email" ? "email" : "text",
      previewId: s(body.previewId, 80), importId: s(body.importId, 80),
      mapping: body.mapping && typeof body.mapping === "object" ? body.mapping : undefined,
      consent: body.consent === true,
      won: Array.isArray(body.won) ? body.won.slice(0, 5000) : undefined,
      fileName: s(body.fileName, 160), fileData: s(body.fileData, 7_200_000), link: s(body.link, 2000),
    });
  }
  try {
    const r = await env.TOS.fetch(`https://tegora-os.internal/api/console/reviews?client=${CLIENT}`, init);
    return new Response(await r.text(), { status: r.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch {
    return json({ error: "upstream" }, 502);
  }
}
