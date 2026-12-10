/**
 * Tegora's lead database — one instance per client.
 *
 * SINGLE-TENANT. Each client gets their own D1 database (cpb-leads,
 * s2r-leads, …), bound as LEADS_DB in their own Worker, matching the Worker,
 * KV namespace and domain they already have to themselves. One client's rows
 * are not in another client's database at all, so a leak is impossible rather
 * than prevented by remembering to scope a query.
 *
 * Copy this file into a client's src/ and set CLIENT_ID to their slug.
 *
 * Two rules it still enforces:
 *
 *  1. EVERY query is scoped by client_id anyway, here, never by the caller.
 *     The database should only ever hold one client, so this filter should be
 *     a no-op — which is exactly why it stays. If a database is ever shared by
 *     accident, or a Worker is deployed with the wrong binding, the scope
 *     holds and the mistake shows up as missing rows rather than someone
 *     else's customers.
 *  2. A write must never be lost because something downstream failed. The row
 *     is committed first; replication to a client's own CRM is recorded
 *     separately and can fail without taking the lead with it.
 *
 * The agency-wide view fans out across each client's database and merges.
 */

export interface LeadsEnv {
  LEADS_DB: D1Database;
  /** This client's slug, e.g. "certified-probooks". */
  CLIENT_ID: string;
}

export interface LeadInput {
  receivedAt: string;
  firstName?: string;
  lastName?: string;
  businessName?: string;
  email?: string;
  phone?: string;
  source?: string;
  answers?: Record<string, string>;
  recommendation?: string;
  country?: string;
  userAgent?: string;
}

export interface LeadRow extends LeadInput {
  id: string;
  clientId: string;
  status: string;
  ownerNote: string | null;
  statusAt: string | null;
  statusBy: string | null;
  disqualifyReason?: string | null;
}

// "disqualified" (Eric, 2026-10-26): always saved with a reason, see updateLead.
export const STATUSES = ["new", "contacted", "won", "lost", "disqualified"] as const;
export type Status = (typeof STATUSES)[number];

function rowToLead(r: Record<string, unknown>): LeadRow {
  let answers: Record<string, string> = {};
  try { answers = r.answers ? JSON.parse(String(r.answers)) : {}; } catch { /* keep {} */ }
  return {
    id: String(r.id),
    clientId: String(r.client_id),
    receivedAt: String(r.received_at),
    firstName: (r.first_name as string) || "",
    lastName: (r.last_name as string) || "",
    businessName: (r.business_name as string) || "",
    email: (r.email as string) || "",
    phone: (r.phone as string) || "",
    source: (r.source as string) || "",
    recommendation: (r.recommendation as string) || "",
    country: (r.country as string) || "",
    userAgent: (r.user_agent as string) || "",
    answers,
    status: String(r.status || "new"),
    ownerNote: (r.owner_note as string) ?? null,
    statusAt: (r.status_at as string) ?? null,
    statusBy: (r.status_by as string) ?? null,
    disqualifyReason: (r.disqualify_reason as string) ?? null,
  };
}

/** Writes the lead and returns its id. Throws only if the row did not commit. */
export async function insertLead(env: LeadsEnv, lead: LeadInput): Promise<string> {
  const id = `${env.CLIENT_ID}:${lead.receivedAt}:${crypto.randomUUID().slice(0, 8)}`;
  await env.LEADS_DB.prepare(
    `INSERT INTO leads (id, client_id, received_at, first_name, last_name, business_name,
       email, phone, source, answers, recommendation, country, user_agent, status, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'new',?)`
  ).bind(
    id, env.CLIENT_ID, lead.receivedAt,
    lead.firstName || null, lead.lastName || null, lead.businessName || null,
    lead.email || null, lead.phone || null, lead.source || null,
    JSON.stringify(lead.answers || {}), lead.recommendation || null,
    lead.country || null, (lead.userAgent || "").slice(0, 250) || null,
    new Date().toISOString()
  ).run();
  return id;
}

export async function listLeads(
  env: LeadsEnv,
  opts: { from?: string; to?: string; status?: string; limit?: number } = {}
): Promise<LeadRow[]> {
  const where: string[] = ["client_id = ?"];
  const binds: unknown[] = [env.CLIENT_ID];
  if (opts.from) { where.push("received_at >= ?"); binds.push(opts.from); }
  if (opts.to) { where.push("received_at <= ?"); binds.push(opts.to + "T23:59:59Z"); }
  if (opts.status) { where.push("status = ?"); binds.push(opts.status); }
  binds.push(Math.min(opts.limit || 500, 1000));

  const { results } = await env.LEADS_DB.prepare(
    `SELECT * FROM leads WHERE ${where.join(" AND ")} ORDER BY received_at DESC LIMIT ?`
  ).bind(...binds).all();
  return (results || []).map(rowToLead);
}

export async function countLeads(
  env: LeadsEnv,
  opts: { from?: string; to?: string; status?: string } = {}
): Promise<number> {
  const where: string[] = ["client_id = ?"];
  const binds: unknown[] = [env.CLIENT_ID];
  if (opts.from) { where.push("received_at >= ?"); binds.push(opts.from); }
  if (opts.to) { where.push("received_at <= ?"); binds.push(opts.to + "T23:59:59Z"); }
  if (opts.status) { where.push("status = ?"); binds.push(opts.status); }
  const row = await env.LEADS_DB.prepare(
    `SELECT COUNT(*) AS n FROM leads WHERE ${where.join(" AND ")}`
  ).bind(...binds).first<{ n: number }>();
  return row?.n || 0;
}

/** Leads per calendar day, for the chart on Results. */
export async function leadsByDay(
  env: LeadsEnv,
  opts: { from?: string; to?: string } = {}
): Promise<Map<string, number>> {
  const where: string[] = ["client_id = ?"];
  const binds: unknown[] = [env.CLIENT_ID];
  if (opts.from) { where.push("received_at >= ?"); binds.push(opts.from); }
  if (opts.to) { where.push("received_at <= ?"); binds.push(opts.to + "T23:59:59Z"); }
  const { results } = await env.LEADS_DB.prepare(
    `SELECT substr(received_at, 1, 10) AS d, COUNT(*) AS n
       FROM leads WHERE ${where.join(" AND ")} GROUP BY d`
  ).bind(...binds).all();
  const out = new Map<string, number>();
  for (const r of results || []) out.set(String(r.d), Number(r.n) || 0);
  return out;
}

/** The client marking a lead contacted/won/lost, or leaving themselves a note.
 *  Scoped by client_id so one console can never edit another's row. */
export async function updateLead(
  env: LeadsEnv,
  id: string,
  patch: { status?: string; ownerNote?: string; by?: string; reason?: string }
): Promise<boolean> {
  const sets: string[] = [];
  const binds: unknown[] = [];
  if (patch.status) {
    if (!STATUSES.includes(patch.status as Status)) return false;
    sets.push("status = ?", "status_at = ?", "status_by = ?");
    binds.push(patch.status, new Date().toISOString(), patch.by || null);
    // Disqualified needs a reason; any other status clears the old one.
    const reason = (patch.reason || "").trim().slice(0, 200);
    if (patch.status === "disqualified" && !reason) return false;
    sets.push("disqualify_reason = ?");
    binds.push(patch.status === "disqualified" ? reason : null);
  }
  if (patch.ownerNote !== undefined) {
    sets.push("owner_note = ?");
    binds.push(patch.ownerNote.slice(0, 2000));
  }
  if (!sets.length) return false;
  binds.push(id, env.CLIENT_ID);

  const res = await env.LEADS_DB.prepare(
    `UPDATE leads SET ${sets.join(", ")} WHERE id = ? AND client_id = ?`
  ).bind(...binds).run();
  return (res.meta?.changes || 0) > 0;
}

/** Records whether a copy of this lead reached somewhere external. */
export async function recordDelivery(
  env: LeadsEnv,
  leadId: string,
  target: string,
  ok: boolean,
  error?: string
): Promise<void> {
  await env.LEADS_DB.prepare(
    `INSERT INTO lead_deliveries (lead_id, target, status, attempts, last_error, updated_at)
     VALUES (?,?,?,1,?,?)
     ON CONFLICT(lead_id, target) DO UPDATE SET
       status = excluded.status,
       attempts = lead_deliveries.attempts + 1,
       last_error = excluded.last_error,
       updated_at = excluded.updated_at`
  ).bind(
    leadId, target, ok ? "sent" : "failed",
    ok ? null : (error || "unknown").slice(0, 300),
    new Date().toISOString()
  ).run();
}
