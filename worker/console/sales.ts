/**
 * Sales pipeline endpoints for the Leads board (/os/leads), per the sales
 * contract (tegora-ops/docs/sales-contract.md). Ported from Tegora Console
 * src/leads.ts on 2026-11-08 as its own module so leads.ts / leadsDb.ts (the
 * original console port) stay untouched:
 *
 *   GET   /api/leads        — leads.ts's list, plus per-lead stage fields and the
 *                             top-level `counts`, `offers`, `contentCards`, `appointment`
 *   PATCH /api/leads        — { id, status, appointmentAt, flag, firstJobValue,
 *         /api/leads/<id>     monthlyRecurring, reason, offerId, contentId, ownerNote }
 *                             through the one stage writer (stages.ts)
 *   POST  /api/leads/stage  — the same writer for Tegora OS automations (service token)
 *   GET   /api/sales-rows   — PII-free rows + stage history for the scorecard
 *
 * All FAIL CLOSED, same gate as leads.ts (accessAuth.ts). Tegora staff can see
 * but never change a lead: it is Eric's / Malik's board.
 *
 * Collision rule (console-routes.ts): his inspection form POSTs /api/leads to
 * the Next.js route. /api/leads/stage is a different path and never a form.
 */
import { hasServiceToken, verifyAccess } from "./accessAuth";
import type { Env } from "./env";
import { handleLeads } from "./leads";
import { listContentCards, listOffers } from "./pickers";
import { boardCounts, FLAGS, moveStage, parseLineage, salesRows, sourceTag, type Flag } from "./stages";

/** What the Booked column is called on this console, and the word for one appointment (Eric's business: inspections). */
export const APPOINTMENT = { label: "Inspection booked", word: "inspection" };

/** This console has Eric's "Disqualified" status (updates-console.json lead_disqualify). */
const HAS_DISQUALIFY = true;

const STAFF = ["andrew@tegora.ai", "andrew.delgado@tegora.io"];
async function whoCanWrite(env: Env, request: Request): Promise<{ email: string | null; canWrite: boolean }> {
  const user = await verifyAccess(env, request);
  const email = user?.email ? user.email.toLowerCase() : null;
  const staff = !!email && (STAFF.includes(email) || email.endsWith("@tegora.ai"));
  return { email, canWrite: !!email && (!staff || env.CLIENT_ID === "tegora") };
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

async function signedIn(env: Env, request: Request): Promise<boolean> {
  return hasServiceToken(env, request) || (await verifyAccess(env, request)) !== null;
}

/** Tegora OS reading the scorecard rows: the console's own CONSOLE_TOKEN as a bearer. */
function hasConsoleToken(env: Env, request: Request): boolean {
  const expected = (env.CONSOLE_TOKEN || "").trim();
  if (!expected) return false;
  return (request.headers.get("Authorization") || "") === `Bearer ${expected}`;
}

const toNum = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(/[$,\s]/g, ""));
  return Number.isFinite(n) ? n : null;
};

const isFlag = (v: unknown): v is Flag | null => v === null || (typeof v === "string" && (FLAGS as readonly string[]).includes(v));

// ── GET /api/leads ───────────────────────────────────────────────────────────

/** The stage columns the shared Leads page reads on each lead, camelCased. */
interface StageFields {
  bookedAt: string | null; appointmentAt: string | null; appointmentFlag: string | null; showedAt: string | null;
  wonAt: string | null; firstJobValue: number | null; monthlyRecurring: number | null; lostAt: string | null;
  lostFrom: string | null; contactedAt: string | null; offerId: string | null; contentId: string | null;
  lineage: ReturnType<typeof parseLineage>; sourceTag: ReturnType<typeof sourceTag>;
}

async function stageFieldsById(env: Env): Promise<Map<string, StageFields>> {
  const { results } = await env.LEADS_DB.prepare(
    `SELECT id, source, answers, lineage, contacted_at, booked_at, appointment_at, appointment_flag, showed_at, won_at,
            first_job_value, monthly_recurring, lost_at, lost_from, offer_id, content_id
       FROM leads WHERE client_id = ? ORDER BY received_at DESC LIMIT 5000`
  ).bind(env.CLIENT_ID).all();
  const s = (v: unknown) => (v === null || v === undefined ? null : String(v));
  const n = (v: unknown) => (v === null || v === undefined ? null : Number(v));
  const out = new Map<string, StageFields>();
  for (const r of results || []) {
    const answers = (() => { try { return JSON.parse(String(r.answers || "{}")) as Record<string, string>; } catch { return {}; } })();
    const lineage = parseLineage(r.lineage);
    out.set(String(r.id), {
      bookedAt: s(r.booked_at), appointmentAt: s(r.appointment_at), appointmentFlag: s(r.appointment_flag), showedAt: s(r.showed_at),
      wonAt: s(r.won_at), firstJobValue: n(r.first_job_value), monthlyRecurring: n(r.monthly_recurring), lostAt: s(r.lost_at),
      lostFrom: s(r.lost_from), contactedAt: s(r.contacted_at), offerId: s(r.offer_id), contentId: s(r.content_id),
      lineage, sourceTag: sourceTag(s(r.source), lineage, answers, String(r.id)),
    });
  }
  return out;
}

/**
 * leads.ts's GET (same gate, same list, same role), with each lead's stage
 * fields added and the board's `counts`, the pickers and the appointment label
 * on top. Each extra is best effort: the list must still load when Tegora OS is down.
 */
export async function handleLeadsSales(env: Env, request: Request): Promise<Response> {
  const base = await handleLeads(env, request);
  if (base.status !== 200) return base;
  const body = (await base.json()) as { count: number; leads: Record<string, unknown>[]; role: string };
  const [fields, counts, offers, contentCards] = await Promise.all([
    stageFieldsById(env).catch(() => null),
    boardCounts(env).catch(() => null),
    listOffers(env),
    listContentCards(env),
  ]);
  const leads = body.leads.map((l) => ({ ...l, ...(fields?.get(String(l.id)) || {}) }));
  return json({ ...body, leads, counts, offers, contentCards, appointment: APPOINTMENT });
}

// ── PATCH /api/leads ─────────────────────────────────────────────────────────

interface PatchBody {
  id?: string; status?: string; ownerNote?: string; at?: string;
  appointmentAt?: string | null; flag?: string | null; firstJobValue?: number | string | null; monthlyRecurring?: number | string | null;
  reason?: string; offerId?: string | null; contentId?: string | null;
}

/**
 * Stage, flag, amounts and lineage go through moveStage (one lead_stages row
 * each); the note is a plain column write. Disqualified keeps Eric's rule from
 * leadsDb.updateLead: always saved with a reason, and any other status clears it.
 * Returns false when nothing changed or the lead / stage / reason is not valid.
 */
async function updateLeadSales(env: Env, id: string, who: string, body: PatchBody): Promise<{ ok: boolean; error?: string }> {
  let changed = false;
  const stageKeys = ["status", "appointmentAt", "flag", "firstJobValue", "monthlyRecurring", "offerId", "contentId"] as const;
  if (stageKeys.some((k) => body[k] !== undefined)) {
    const reason = (body.reason || "").trim().slice(0, 200);
    if (body.status === "disqualified" && !reason) return { ok: false, error: "A reason is needed to disqualify a lead." };
    const r = await moveStage(env, {
      id, to: body.status, at: body.at, by: who,
      appointmentAt: body.appointmentAt, flag: body.flag as Flag | null | undefined,
      firstJobValue: body.firstJobValue === undefined ? undefined : toNum(body.firstJobValue),
      monthlyRecurring: body.monthlyRecurring === undefined ? undefined : toNum(body.monthlyRecurring),
      reason, offerId: body.offerId, contentId: body.contentId,
    }, { disqualify: HAS_DISQUALIFY });
    if (!r.ok) {
      if (r.error === "not_found") return { ok: false, error: "No such lead." };
      if (r.error === "bad_stage") return { ok: false, error: "status must be one of new, contacted, booked, showed, won, lost, disqualified" };
      return { ok: false, error: "flag must be no_show, rescheduled or null" };
    }
    if (r.changed && body.status !== undefined) {
      await env.LEADS_DB.prepare(`UPDATE leads SET disqualify_reason = ? WHERE id = ? AND client_id = ?`)
        .bind(body.status === "disqualified" ? reason : null, id, env.CLIENT_ID).run();
    }
    changed = r.changed;
  }
  if (body.ownerNote !== undefined) {
    const res = await env.LEADS_DB.prepare(`UPDATE leads SET owner_note = ? WHERE id = ? AND client_id = ?`)
      .bind(String(body.ownerNote).slice(0, 2000), id, env.CLIENT_ID).run();
    changed = changed || (res.meta?.changes || 0) > 0;
  }
  return { ok: changed };
}

async function applyLeadPatch(env: Env, request: Request, id: string, body: PatchBody): Promise<Response> {
  const who = await whoCanWrite(env, request);
  if (!who.canWrite) {
    return json({ error: "view_only", message: "Only the business owner can change a lead." }, 403);
  }
  if (body.flag !== undefined && !isFlag(body.flag)) return json({ error: "flag must be no_show, rescheduled or null" }, 400);
  const r = await updateLeadSales(env, id, who.email || "unknown", body);
  if (r.ok) return json({ ok: true }, 200);
  if (r.error === "No such lead.") return json({ error: r.error }, 404);
  if (r.error) return json({ error: "invalid", message: r.error }, 400);
  return json({ error: "No such lead, or nothing to change." }, 404);
}

/** PATCH /api/leads/<id> (older page builds). */
export async function handleLeadUpdateSales(env: Env, request: Request, id: string): Promise<Response> {
  if (!(await signedIn(env, request))) return json({ error: "sign_in_required" }, 403);
  let body: PatchBody;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON body." }, 400); }
  return applyLeadPatch(env, request, decodeURIComponent(id), body);
}

/** PATCH /api/leads with { id, ... }: what the shared Leads page sends. */
export async function handleLeadPatchSales(env: Env, request: Request): Promise<Response> {
  if (!(await signedIn(env, request))) return json({ error: "sign_in_required" }, 403);
  let body: PatchBody;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON body." }, 400); }
  const b = body as Record<string, unknown>;
  // Add-by-hand, contact edits and delete/undo need Tegora Console's leadEdit
  // columns (original, extra, deleted_at), which this lead database does not have yet.
  if (b.create === true || b.contact || typeof b.deleted === "boolean") {
    return json({ error: "unsupported", message: "Adding, editing or deleting a lead by hand is not switched on for this console yet." }, 400);
  }
  if (typeof body.id !== "string" || !body.id) return json({ error: "id required" }, 400);
  return applyLeadPatch(env, request, body.id, body);
}

// ── POST /api/leads/stage ────────────────────────────────────────────────────

/**
 * The stage writer for Tegora OS automations with our service token
 * (LEADS_TOKEN), or the signed-in owner. Body per the sales contract:
 * { id, to?, at?, by?, appointmentAt?, flag?, firstJobValue?, monthlyRecurring?,
 * reason?, offerId?, contentId?, meta? }. { id, flag } alone sets/clears the
 * flag; { id, offerId, contentId } edits lineage; both still write a history
 * row. Moving to the current stage is a no-op { ok: true, changed: false }.
 */
export async function handleLeadStage(env: Env, request: Request): Promise<Response> {
  const service = hasServiceToken(env, request);
  let by: string;
  if (service) {
    by = "auto";
  } else {
    const who = await whoCanWrite(env, request);
    if (!who.email) return json({ error: "sign_in_required" }, 403);
    if (!who.canWrite) return json({ error: "view_only", message: "Only the business owner can change a lead." }, 403);
    by = who.email;
  }
  const b = (await request.json().catch(() => null)) as (PatchBody & { to?: string; by?: string; meta?: Record<string, unknown> }) | null;
  if (!b || typeof b.id !== "string" || !b.id) return json({ error: "id required" }, 400);
  if (b.flag !== undefined && !isFlag(b.flag)) return json({ error: "flag must be no_show, rescheduled or null" }, 400);
  // Who did it: the automation names itself (auto:booking …); a person is their verified sign-in, never the body.
  if (service && typeof b.by === "string" && b.by.trim()) by = b.by.trim().slice(0, 120);
  const reason = (b.reason || "").trim().slice(0, 200);
  if (b.to === "disqualified" && !reason) return json({ error: "invalid", message: "A reason is needed to disqualify a lead." }, 400);
  const r = await moveStage(env, {
    id: b.id, to: b.to, at: b.at, by,
    appointmentAt: b.appointmentAt, flag: b.flag as Flag | null | undefined,
    firstJobValue: b.firstJobValue === undefined ? undefined : toNum(b.firstJobValue),
    monthlyRecurring: b.monthlyRecurring === undefined ? undefined : toNum(b.monthlyRecurring),
    reason, offerId: b.offerId, contentId: b.contentId,
    meta: b.meta && typeof b.meta === "object" ? b.meta : undefined,
  }, { disqualify: HAS_DISQUALIFY });
  if (!r.ok) {
    if (r.error === "not_found") return json({ error: "No such lead." }, 404);
    return json({ error: r.error === "bad_stage" ? "to must be one of new, contacted, booked, showed, won, lost, disqualified" : "flag must be no_show, rescheduled or null" }, 400);
  }
  if (r.changed && b.to !== undefined) {
    await env.LEADS_DB.prepare(`UPDATE leads SET disqualify_reason = ? WHERE id = ? AND client_id = ?`)
      .bind(b.to === "disqualified" ? reason : null, b.id, env.CLIENT_ID).run();
  }
  return json({ ok: true, changed: r.changed, lead: r.lead });
}

// ── GET /api/sales-rows ──────────────────────────────────────────────────────

/**
 * GET /api/sales-rows?since=YYYY-MM-DD — rows and stage history without any
 * personal data, for the scorecard. Tegora OS calls it with this console's
 * CONSOLE_TOKEN; the console's own Leads page reads it signed in.
 */
export async function handleSalesRows(env: Env, request: Request): Promise<Response> {
  if (!hasConsoleToken(env, request) && !(await signedIn(env, request))) return json({ error: "sign_in_required" }, 403);
  const url = new URL(request.url);
  const raw = (url.searchParams.get("since") || "").trim();
  const since = /^\d{4}-\d{2}-\d{2}/.test(raw) ? (raw.length === 10 ? raw + "T00:00:00Z" : raw.slice(0, 40)) : new Date(Date.now() - 90 * 86_400_000).toISOString();
  const data = await salesRows(env, since);
  return json({ client: env.CLIENT_ID, appointment: APPOINTMENT, ...data });
}
