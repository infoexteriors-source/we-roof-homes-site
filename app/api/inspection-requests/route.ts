import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/leads";
import { sendCalculatorWebhook } from "@/lib/calculator-leads";
import { stormPayload, stormSchema } from "@/lib/storm-inspection";
import { business } from "@/lib/content";
import { isAllowedFormOrigin } from "@/lib/form-origin";
import { clientIp } from "@/lib/platform";
export const runtime = "nodejs";

/** Storm-damage inspection requests from /insurance-claims. JSON only; the form needs JavaScript. */
const fail = (status: number, error: string) => NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: NextRequest) {
  try {
    if (!isAllowedFormOrigin(request)) return fail(403, "Please submit from the WeRoof website.");
    if (!request.headers.get("content-type")?.includes("application/json")) return fail(415, "Please use the form on this page.");
    const text = await request.text();
    if (text.length > 16000) return fail(413, "The request is too large.");
    let raw: unknown;
    try { raw = JSON.parse(text); } catch { return fail(400, "Please check your form details."); }
    const parsed = stormSchema.safeParse(raw);
    if (!parsed.success) return fail(400, parsed.error.issues[0]?.message || "Please check the highlighted answers.");
    const input = parsed.data;
    if (input.website) return fail(400, "Unable to accept this request.");
    const ip = clientIp(request);
    if (!(await rateLimit(ip))) return fail(429, "Too many attempts. Please wait a few minutes or call us.");
    if (process.env.TURNSTILE_SECRET_KEY) {
      if (!input.turnstileToken) return fail(400, "Please complete the spam-prevention check.");
      const verify = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY, response: input.turnstileToken, remoteip: ip }),
        signal: AbortSignal.timeout(6000),
      });
      const result = await verify.json();
      if (!result.success) return fail(400, "The spam-prevention check expired. Please try again.");
    } else if (process.env.NODE_ENV === "production") {
      return fail(503, `Online requests are temporarily unavailable. Please call ${business.phone}.`);
    }
    const payload = await sendCalculatorWebhook(stormPayload(input));
    return NextResponse.json({ ok: true, id: payload.id }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    // The message names the failing step, never the homeowner.
    console.error("Storm inspection request not delivered; no personal data logged.", err instanceof Error ? err.message : "unknown");
    return fail(503, `Your request was not delivered. Please retry or call ${business.phone}.`);
  }
}
