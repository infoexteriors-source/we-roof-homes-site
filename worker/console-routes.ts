/**
 * Tegora: routes for the client console (/os), ported from JB Athletics (which
 * took them from K&E). Runs in worker/entry.ts before the Next.js app.
 *
 * Returns a Response for console traffic, or null to let the site handle it.
 *
 * Collision rule: his inspection form POSTs /api/leads (Next route). The
 * console's Leads tab only GETs /api/leads and PATCHes /api/leads/<id>, so the
 * method decides. Never route a POST to /api/leads here. (/api/leads/stage is a
 * different path: the stage writer, never his form.)
 */
import type { Env } from "./env";
import { recordView } from "./console/analytics";
import { recordCall } from "./console/calls";
import { handleReception, handleVoice } from "./console/reception";
import { handleQuestions } from "./console/questions";
import { handleReviews } from "./console/reviews";
import { handleUploads } from "./console/uploads";
import { handleRankings } from "./console/rankings";
import { handleGoals } from "./console/goals";
import { handleMyRequests, handleRequest, handleRequestsList } from "./console/requests";
import { handleUpdatesStats } from "./console/updatesStats";
// Sales pipeline (2026-11-08): stage fields, counts and pickers on GET, stage
// writer on PATCH, plus /api/leads/stage and /api/sales-rows. Wraps leads.ts.
import { handleLeadsSales, handleLeadPatchSales, handleLeadUpdateSales, handleLeadStage, handleSalesRows } from "./console/sales";
import { handleSeen } from "./console/seen";

const ASSET_EXT = /\.(css|js|png|jpe?g|webp|svg|ico|xml|txt|mp4|vtt|woff2?|json|map|pdf)$/i;

/** /os -> /os/index.html, /os/leads -> /os/leads.html; files pass through. */
function consoleAssetPath(pathname: string): string {
  if (pathname === "/os" || pathname === "/os/") return "/os/index.html";
  if (ASSET_EXT.test(pathname) || pathname.endsWith(".html")) return pathname;
  return pathname.replace(/\/$/, "") + ".html";
}

export async function handleConsole(request: Request, env: Env, ctx: ExecutionContext, url: URL): Promise<Response | null> {
  const p = url.pathname;
  const m = request.method;

  if (p === "/updates" || p.startsWith("/updates/")) {
    const rest = p.slice("/updates".length) || "/";
    return Response.redirect(new URL("/os" + rest + url.search, url).toString(), 301);
  }

  if (p === "/os" || p.startsWith("/os/")) {
    const res = await env.ASSETS.fetch(new Request(new URL(consoleAssetPath(p), url.origin), request));
    const out = new Response(res.body, res);
    // A private log, never something to index.
    out.headers.set("X-Robots-Tag", "noindex, nofollow");
    if (!ASSET_EXT.test(p)) out.headers.set("Cache-Control", "no-store");
    return out;
  }

  if (p === "/api/track/call" && m === "POST") return recordCall(env, request);
  if (p === "/api/reception") return handleReception(env, request);
  if (p === "/twilio/voice") return handleVoice(env, request);
  if (p === "/api/questions") return handleQuestions(env, request);
  if (p === "/api/reviews") return handleReviews(env, request);
  if (p === "/api/uploads" || p === "/api/uploads/file") return handleUploads(env, request, url);
  if (p === "/api/seen" || p.startsWith("/api/seen/")) return handleSeen(env, request);
  if (p === "/api/rankings" && m === "GET") return handleRankings(env, request);
  if (p === "/api/goals" && m === "GET") return handleGoals(env, request);
  if (p === "/api/request" && m === "POST") return handleRequest(env, request);
  if (p === "/api/requests/mine" && m === "GET") return handleMyRequests(env, request);
  if (p === "/api/requests" && m === "GET") return handleRequestsList(env, request);
  if (p === "/api/updates-stats" && m === "GET") return handleUpdatesStats(env, request, ctx);
  // Leads fail closed (console/leads.ts): no verified Access session, no data.
  if (p === "/api/leads" && m === "GET") return handleLeadsSales(env, request);
  if (p === "/api/leads" && m === "PATCH") return handleLeadPatchSales(env, request);
  // Stage writer for Tegora OS automations (service token) or the signed-in owner. Not a form.
  if (p === "/api/leads/stage" && m === "POST") return handleLeadStage(env, request);
  if (p.startsWith("/api/leads/") && m === "PATCH") return handleLeadUpdateSales(env, request, p.slice("/api/leads/".length));
  // Scorecard rows, no personal data: Tegora OS with CONSOLE_TOKEN, or the signed-in page.
  if (p === "/api/sales-rows" && m === "GET") return handleSalesRows(env, request);

  // Not console traffic: let the site answer (countView runs after it has).
  return null;
}

/**
 * Count a page view (first-party KV counter, no cookies) once the site has
 * answered: never the console itself, the API, files, or preview hosts, and
 * only pages that exist. Bots probing made-up addresses (/wp-login.php and the
 * like) were each getting a counter of their own.
 */
export function countView(request: Request, env: Env, ctx: ExecutionContext, url: URL, response: Response): void {
  const p = url.pathname;
  if (request.method === "GET" && !url.hostname.endsWith(".workers.dev") && !p.startsWith("/api/")
      && !p.startsWith("/_next/") && !p.startsWith("/assets/") && !ASSET_EXT.test(p)
      && response.status < 400) {
    ctx.waitUntil(recordView(env, request, p).catch(() => {}));
  }
}
