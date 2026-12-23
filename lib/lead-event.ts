/**
 * Instant new-lead text to Eric and Arya, with the caller's details (Eric, 2026-12-11:
 * "include the lead details in the text too so you can tap the number to call").
 *
 * Tegora Ops already texts the numbers Eric opted in (KV plead:sms:weroof) from Tegora's
 * line, but only from its 5-minute sweep, which carries no names or numbers. Pushing the
 * lead the moment the intake has saved it sends "who · (240) 555-0100 · what" instead,
 * and the sweep then skips it (same lead id). The details are used for that text only:
 * Tegora Ops never stores them (portfolio-alerts.js cleanContact).
 *
 * Best effort: a failed push costs nothing, the sweep still texts within 5 minutes.
 */
type Fetcher = { fetch: typeof fetch };
export type LeadEventEnv = { TOS?: Fetcher; CONSOLE_TOKEN?: string };
export type LeadContact = { name: string; phone: string; what?: string; zip?: string; email?: string };

/** Same rule as the intake's isTestLead: practice leads never text anyone. */
export const isTestContact = (c: LeadContact) =>
  /\btest\b/i.test(c.name) || /@tegora\.(ai|io)$/i.test(c.email || "");

/** The saved lead's id from the intake's reply; "" when it was a retry (already announced). */
export async function intakeLeadId(res: Response): Promise<string> {
  try {
    const j = (await res.clone().json()) as { leadId?: string; stored?: boolean };
    return j.stored === false ? "" : String(j.leadId || "");
  } catch {
    return "";
  }
}

/** Short, plain summary of what the homeowner asked for, for the owner on the call
 *  (service, scope, timing, insurance, notes). Joined with ", ", at most 240 characters. */
export function whatOf(parts: (string | false | null | undefined)[]): string {
  const out = parts.map((p) => (p || "").replace(/\s+/g, " ").trim()).filter(Boolean).join(", ");
  return out.length > 240 ? `${out.slice(0, 239).trimEnd()}…` : out;
}

type Obj = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "").trim();
const list = (v: unknown) => (Array.isArray(v) ? v.map(str).filter(Boolean).join(" + ") : str(v));
const yes = (v: unknown) => v === true || v === "true";

const CALC_SERVICE: Record<string, string> = { roof: "Roof replacement", siding: "Siding", gutters: "Gutters" };
const MATERIAL: Record<string, string> = {
  architectural: "architectural shingles", designer: "designer shingles", metal: "standing-seam metal",
  "synthetic-slate": "synthetic slate", vinyl: "vinyl siding", "insulated-vinyl": "insulated vinyl siding",
  "fiber-cement": "fiber cement siding", "5in": "5-inch gutters", "6in": "6-inch gutters",
};

/** The text's source label and contact for any payload the site sends the intake
 *  (calculator estimate, unfinished calculator, storm inspection). null = no contact. */
export function payloadLead(payload: Obj): { source: string; contact: LeadContact } | null {
  const type = str(payload.type);
  const c = (payload.contact || {}) as Obj;
  if (!payload.contact) return null;
  const name = [str(c.firstName), str(c.lastName)].filter(Boolean).join(" ");
  const base = { name, phone: str(c.phone), email: str(c.email), zip: str(c.zip) };
  if (type === "storm_inspection_request") {
    const s = (payload.storm || {}) as Obj;
    const claim = str(s.claimFiled);
    return {
      source: "Storm damage form",
      contact: { ...base, what: whatOf([
        "Storm damage inspection", list(s.concerns), str(s.timing) && `storm ${str(s.timing).toLowerCase()}`,
        claim && `insurance claim filed: ${claim.toLowerCase()}`,
      ]) },
    };
  }
  if (type === "calculator_saved_interest") {
    return { source: "Cost calculator", contact: { ...base, what: "Started the cost calculator (not finished), asked to be contacted" } };
  }
  const calc = (payload.calculation || {}) as Obj;
  const p = (payload.project || {}) as Obj;
  const range = str(((payload.planningRange || {}) as Obj).formatted);
  const service = CALC_SERVICE[str(calc.service)] || "Cost";
  const need = str(p.need);
  const timeline = str(p.timeline);
  return {
    source: "Cost calculator",
    contact: { ...base, what: whatOf([
      `${service} estimate${range ? ` ${range}` : ""}`,
      yes(p.inspectionRequested) && "wants an inspection",
      need && need !== "Not sure yet" && need,
      need === "Storm damage" && "possible insurance claim",
      timeline && timeline !== "Just planning" ? timeline.toLowerCase() : timeline && "just planning",
      str(p.contactMethod) === "Phone call" && `prefers a call${str(p.contactTime) && str(p.contactTime) !== "Any time" ? ` (${str(p.contactTime).toLowerCase()})` : ""}`,
      str(p.notes) && `note: ${str(p.notes)}`,
      MATERIAL[str(calc.material)] || MATERIAL[str(calc.gutter)],
      list(p.interests) && `also ${list(p.interests).toLowerCase()}`,
      str(p.financing) === "Interested" || str(p.financing) === "Show me options" ? "asked about financing" : "",
    ]) },
  };
}

/** The JSON Tegora Ops receives. PII lives only inside `contact` (used for the text, never stored). */
export function leadEventBody(leadId: string, source: string, c: LeadContact, receivedAt = new Date().toISOString()) {
  return {
    id: leadId, received_at: receivedAt, source, status: "new", test: isTestContact(c),
    contact: { name: c.name, phone: c.phone, email: c.email || "", what: whatOf([c.what]), zip: c.zip || "" },
  };
}

export async function announceLead(env: LeadEventEnv, leadId: string, source: string, c: LeadContact): Promise<void> {
  if (!env.TOS || !env.CONSOLE_TOKEN || !leadId) return;
  try {
    await env.TOS.fetch("https://tegora-os.internal/api/console/lead-event?client=weroof", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.CONSOLE_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(leadEventBody(leadId, source, c)),
      signal: AbortSignal.timeout(2000),
    });
  } catch { /* the 5-minute sweep still sends the plain text */ }
}
