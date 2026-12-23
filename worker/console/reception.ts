import type { Env } from "./env";
import { announceLead, intakeLeadId, whatOf } from "../../lib/lead-event";

/**
 * Eric's AI receptionist (2026-12-06). Calls he misses on (240) 667-5275 forward from
 * RingCentral to the texting line (240) 221-5867, whose Twilio Voice URL is
 * POST /twilio/voice here. That asks ElevenLabs to take the call (register-call) and
 * returns the TwiML that streams it to the agent "We Roof Homes receptionist".
 *
 * POST /api/reception is the agent's save_lead webhook tool. It signs the call as a
 * lead exactly like the website forms (lib/leads.ts) and hands it to the weroof-leads
 * intake Worker, so a call lands on the Leads board, in JobNimbus and in Eric's email
 * like any form. Practice calls ("Test" in a name, an @tegora.ai email) stay on the
 * board only: the intake skips JobNimbus and email for them.
 */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

const say = (ok: boolean) => json(ok
  ? { ok: true, message: "Saved. Eric will see their details and call them back." }
  : { ok: false, message: "Could not save right now. Repeat their name and number back, and say Eric will call them back." },
  ok ? 200 : 500);

// Pasted keys pick up stray spaces, quotes and a "Bearer" prefix; ignore them on both sides.
const cleanKey = (v: string | null | undefined) =>
  String(v || "").trim().replace(/^bearer[:\s]+/i, "").replace(/^["']+|["']+$/g, "").trim();

function same(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

const s = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);

/** "(240) 555-0100" / "2405550100" -> "+12405550100"; anything else kept as given. */
function e164(raw: string): string {
  const d = raw.replace(/\D/g, "");
  if (d.length === 10) return `+1${d}`;
  if (d.length === 11 && d.startsWith("1")) return `+${d}`;
  return raw;
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
  return [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function handleReception(env: Env, request: Request): Promise<Response> {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const got = cleanKey(request.headers.get("Authorization")), want = cleanKey(env.RECEPTION_TOKEN);
  if (!want || !same(got, want)) {
    console.warn("reception key mismatch", JSON.stringify({ header: !!request.headers.get("Authorization"), gotLen: got.length, wantLen: want.length }));
    return json({ error: "unauthorized" }, 401);
  }
  if (!env.LEADS_INTAKE || !env.CRM_WEBHOOK_URL || !env.CRM_WEBHOOK_SECRET) return say(false);

  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const name = s(b.name, 80);
  const phone = e164(s(b.phone, 30));
  const email = s(b.email, 160).toLowerCase();
  if (!phone && !email) return say(false);
  const [firstName, ...rest] = name.split(/\s+/).filter(Boolean);

  const payload = JSON.stringify({
    type: "ai_receptionist_call",
    id: `call-${crypto.randomUUID()}`,
    submittedAt: new Date().toISOString(),
    caller: {
      firstName: firstName || "Caller", lastName: rest.join(" "),
      phone, email, address: s(b.address, 240), zip: s(b.zip, 10),
    },
    reason: s(b.reason, 500),
    service: s(b.service, 60),
    urgent: b.urgent === true || b.urgent === "true",
    callbackTime: s(b.callback_time, 120),
    notes: s(b.notes, 1000),
    callerId: e164(s(b.caller_id, 30)),
  });
  const timestamp = String(Math.floor(Date.now() / 1000));
  try {
    const r = await env.LEADS_INTAKE.fetch(env.CRM_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-WeRoof-Timestamp": timestamp,
        "X-WeRoof-Signature": await hmacHex(env.CRM_WEBHOOK_SECRET, `${timestamp}.${payload}`),
      },
      body: payload,
    });
    if (!r.ok) { console.error("reception intake rejected", r.status); return say(false); }
    const leadId = await intakeLeadId(r);
    const urgent = b.urgent === true || b.urgent === "true";
    if (leadId) await announceLead(env, leadId, "AI receptionist call", {
      name, phone, email, zip: s(b.zip, 10),
      what: whatOf([
        urgent && "URGENT (active leak or storm damage)", s(b.reason, 120), s(b.service, 60),
        s(b.address, 120) && `at ${s(b.address, 120)}`, s(b.callback_time, 60) && `call back ${s(b.callback_time, 60)}`,
        s(b.notes, 120) && `note: ${s(b.notes, 120)}`,
      ]),
    });
  } catch (err) {
    console.error("reception intake failed", (err as Error).message);
    return say(false);
  }
  return say(true);
}

/** When ElevenLabs can't take the call: Twilio's voicemail helper records a message and emails the
 *  recording link to info@, so a caller never hits silence or a loop back to RingCentral. (A bare
 *  <Record> posts back to this same URL and starts over: found on the first test call.) */
const VOICEMAIL = "https://twimlets.com/voicemail?Email=info%40weroofhomes.com&Message=" +
  encodeURIComponent("Thanks for calling We Roof Homes. Sorry we missed you. Please leave your name, number and what's going on with your roof after the tone, and Eric will call you back.");
const FALLBACK = `<?xml version="1.0" encoding="UTF-8"?><Response><Redirect method="GET">${VOICEMAIL.replace(/&/g, "&amp;")}</Redirect></Response>`;
const xml = (body: string) => new Response(body, { headers: { "Content-Type": "text/xml" } });

/** Twilio Voice URL of (240) 221-5867: hand the call to the ElevenLabs agent. */
export async function handleVoice(env: Env, request: Request): Promise<Response> {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const form = await request.formData().catch(() => null);
  const from = String(form?.get("From") || ""), to = String(form?.get("To") || "");
  // Only the receptionist line; anything else posting here gets the voicemail.
  if (!env.ELEVENLABS_API_KEY || !env.ELEVENLABS_AGENT_ID || to !== env.RECEPTION_NUMBER) return xml(FALLBACK);
  try {
    const r = await fetch("https://api.elevenlabs.io/v1/convai/twilio/register-call", {
      method: "POST",
      headers: { "xi-api-key": env.ELEVENLABS_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        agent_id: env.ELEVENLABS_AGENT_ID, from_number: from, to_number: to, direction: "inbound",
        conversation_initiation_client_data: { dynamic_variables: { caller_id: from } },
      }),
    });
    const twiml = await r.text();
    if (!r.ok || !twiml.includes("<Response")) { console.error("register-call failed", r.status, twiml.slice(0, 200)); return xml(FALLBACK); }
    return xml(twiml);
  } catch (err) {
    console.error("register-call error", (err as Error).message);
    return xml(FALLBACK);
  }
}
