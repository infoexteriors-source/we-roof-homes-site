import type { Env } from "./env";
import { bumpCounter } from "./counters";

/**
 * First-party visit counter (from Stretch 2 Recover). Every page on this site
 * runs through the Worker, so it can count views itself: no cookies, no
 * third-party beacon. Keys match what console/updatesStats.ts reads:
 * stats:day:<date>, stats:path:<date>:<path>, stats:ref:<date>:<host>.
 * KV read-modify-write can lose a hit under concurrency; the numbers are
 * directional. Cloudflare Web Analytics replaces them once configured.
 */
const BOT = /bot|crawler|spider|crawling|slurp|bingpreview|headless|curl|wget|python-requests|monitor|pingdom|uptime|lighthouse|tegora/i;

/** Never a visitor: Tegora's own tools (they name themselves "tegora"), Cloudflare's
 *  headless browser, or anyone signed in to the console (the owner, Tegora staff). */
function isOurs(request: Request): boolean {
  const h = request.headers;
  if (h.has("cf-brapi-devtools") || h.has("cf-biso-devtools") || h.has("signature-agent")) return true;
  return /(?:^|;\s*)(?:CF_Authorization|agc_owner)=/.test(h.get("Cookie") || "");
}

/** Same value and 400-day expiry as before; the count also rides in key
 *  metadata so the Results page reads a whole period in one list (counters.ts). */
const bump = (env: Env, key: string) => bumpCounter(env.STORE, key);

export async function recordView(env: Env, request: Request, pathname: string): Promise<void> {
  const ua = request.headers.get("User-Agent") || "";
  if (!ua || BOT.test(ua) || isOurs(request)) return;
  const day = new Date().toISOString().slice(0, 10);
  const path = pathname.length > 60 ? pathname.slice(0, 60) : pathname;
  const jobs = [bump(env, `stats:day:${day}`), bump(env, `stats:path:${day}:${path}`)];
  const ref = request.headers.get("Referer");
  if (ref) {
    try {
      const host = new URL(ref).hostname.replace(/^www\./, "");
      if (!host.endsWith("workers.dev") && !host.endsWith("weroofhomes.com")) {
        jobs.push(bump(env, `stats:ref:${day}:${host.slice(0, 50)}`));
      }
    } catch { /* malformed Referer */ }
  }
  await Promise.all(jobs);
}
