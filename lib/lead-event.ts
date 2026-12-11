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

export async function announceLead(env: LeadEventEnv, leadId: string, source: string, c: LeadContact): Promise<void> {
  if (!env.TOS || !env.CONSOLE_TOKEN || !leadId) return;
  try {
    await env.TOS.fetch("https://tegora-os.internal/api/console/lead-event?client=weroof", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.CONSOLE_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        id: leadId, received_at: new Date().toISOString(), source, status: "new", test: isTestContact(c),
        contact: { name: c.name, phone: c.phone, what: c.what || "", zip: c.zip || "" },
      }),
      signal: AbortSignal.timeout(2000),
    });
  } catch { /* the 5-minute sweep still sends the plain text */ }
}
