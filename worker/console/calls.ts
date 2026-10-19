import type { Env } from "./env";
import { bumpCounter } from "./counters";

/**
 * POST /api/track/call: a tap on K&E's phone number, sent by the website.
 *
 * Counted under its own `calls:` prefix, not `stats:`, because
 * updatesStats.ts treats any `stats:` key as proof the visit counter is
 * running. A tap is intent to call, not a connected call; the console labels
 * it "tapped to call". Nothing about the visitor is stored, only the page.
 */
const BOT = /bot|crawler|spider|crawling|slurp|bingpreview|headless|curl|wget|python-requests|monitor|pingdom|uptime/i;

/** Same value and 400-day expiry as before; the count also rides in key
 *  metadata so the Results page reads a whole period in one list (counters.ts). */
const bump = (env: Env, key: string) => bumpCounter(env.STORE, key);

export async function recordCall(env: Env, request: Request): Promise<Response> {
  const ok = new Response(null, { status: 204 });
  const ua = request.headers.get("User-Agent") || "";
  if (!ua || BOT.test(ua)) return ok;
  let page = "/";
  try {
    const b = (await request.json()) as { page?: string };
    if (typeof b.page === "string" && b.page.startsWith("/")) page = b.page.slice(0, 60);
  } catch { /* odd body: still count the tap */ }
  const day = new Date().toISOString().slice(0, 10);
  await Promise.all([bump(env, `calls:day:${day}`), bump(env, `calls:page:${day}:${page}`)]);
  return ok;
}
