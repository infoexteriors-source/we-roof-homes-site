/**
 * Sales stages for the Leads board: new → contacted → booked → showed → won | lost
 * (+ disqualified, which We Roof Homes has). Copied from Tegora Console
 * src/stages.ts (2026-11-08); needs leads-intake/migrations/0005_sales_stages.sql.
 *
 * We Roof's leads table (leads-intake migrations 0001-0005) has no deleted_at
 * or merged_ids column (Tegora Console migrations 003/005 were never part of
 * this client), so salesRows here reads every row and merged_ids is always [].
 *
 * Every stage change, flag and lineage edit writes one `lead_stages` row, so
 * the scorecard (Tegora OS) reads history, never the current column. The
 * shapes here are fixed by the sales contract (tegora-ops/docs/sales-contract.md):
 * change nothing without telling the Tegora OS side.
 *
 * The pure parts (sourceTag, isTestLead, cleanLineage, mergeLineage,
 * headerCounts) have no D1 or Workers types so `node --test` covers them.
 */

export const STAGES = ["new", "contacted", "booked", "showed", "won", "lost"] as const;
export type Stage = (typeof STAGES)[number];
export const FLAGS = ["no_show", "rescheduled"] as const;
export type Flag = (typeof FLAGS)[number];

/** The statuses a console accepts: the six stages, plus disqualified where the console has it. */
export function statusesFor(disqualify: boolean): string[] {
  return disqualify ? [...STAGES, "disqualified"] : [...STAGES];
}

// ── Lineage (first touch at the top, last touch under `last`) ────────────────

export interface Touch {
  utm_source?: string; utm_medium?: string; utm_campaign?: string; utm_content?: string;
  landing_page?: string; referrer?: string;
}
export interface Lineage extends Touch { first_seen_at?: string; last?: Touch }

const TOUCH_KEYS: (keyof Touch)[] = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "landing_page", "referrer"];
function cleanValue(v: unknown, max: number): string {
  return String(v ?? "").trim().toLowerCase().replace(/[^a-z0-9 ._:/+-]/g, "").slice(0, max);
}
function cleanTouch(raw: unknown): Touch | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const out: Touch = {};
  for (const k of TOUCH_KEYS) {
    const v = cleanValue(r[k], k === "landing_page" || k === "referrer" ? 200 : 80);
    if (v) out[k] = v;
  }
  return Object.keys(out).length ? out : null;
}

/** Lineage as it arrives on any lead-creating route, tidied to the contract's charset and lengths. Null when empty. */
export function cleanLineage(raw: unknown): Lineage | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const first = cleanTouch(r) || {};
  const out: Lineage = { ...first };
  const seen = String(r.first_seen_at || "").trim();
  if (/^\d{4}-\d{2}-\d{2}T/.test(seen)) out.first_seen_at = seen.slice(0, 40);
  const last = cleanTouch(r.last);
  if (last) out.last = last;
  return Object.keys(out).length ? out : null;
}

/** On merge the existing lineage wins (first touch); the newcomer becomes `last`. */
export function mergeLineage(existing: Lineage | null, incoming: Lineage | null): Lineage | null {
  if (!existing) return incoming;
  if (!incoming) return existing;
  const last = incoming.last || cleanTouch(incoming) || existing.last;
  return { ...existing, ...(last ? { last } : {}) };
}

export function parseLineage(v: unknown): Lineage | null {
  if (!v) return null;
  try { return cleanLineage(typeof v === "string" ? JSON.parse(v) : v); } catch { return null; }
}

// ── Source tag ───────────────────────────────────────────────────────────────

export type SourceTag = "website_form" | "quote_quiz" | "phone_call" | "ai_receptionist" | "gbp" | "booking_page" | "ads" | "instagram" | "referral" | "manual" | "other";

/** What brought a manual lead in (answers["What brought them in"]). */
export const BROUGHT_KEY = "What brought them in";

/**
 * The contract's rules, first match wins. `id` is optional: a tegora:book:
 * id is the booking page even when the source text says something else.
 */
export function sourceTag(source: string | null | undefined, lineage: Lineage | null | undefined, answers: Record<string, string> | null | undefined, id?: string): SourceTag {
  const s = String(source || "").trim();
  const l = s.toLowerCase();
  if (l.includes("quiz")) return "quote_quiz";
  if (l.includes("ai receptionist")) return "ai_receptionist";
  if (l.startsWith("phone call")) return "phone_call";
  if (l.includes("booked call") || l.includes("booking page") || (id || "").startsWith("tegora:book:")) return "booking_page";
  if (l.includes("added by hand")) {
    const b = String((answers || {})[BROUGHT_KEY] || "").trim().toLowerCase();
    if (b.startsWith("google") || b.startsWith("search")) return "gbp";
    if (b.startsWith("referral")) return "referral";
    if (b.startsWith("ads")) return "ads";
    if (b.startsWith("dms")) return "instagram";
    if (b.startsWith("calling")) return "phone_call";
    // Organic content carries the post in content_id; email has no tag of its own.
    if (b.startsWith("organic") || b.startsWith("email")) return "other";
    return "manual";
  }
  const medium = String(lineage?.utm_medium || "").toLowerCase();
  const src = String(lineage?.utm_source || "").toLowerCase();
  if (["cpc", "paid", "ads"].includes(medium) || ["google_ads", "meta_ads", "facebook_ads"].includes(src)) return "ads";
  if (["instagram", "ig"].includes(src)) return "instagram";
  if (l === "google profile") return "gbp";
  if (l.includes("referral")) return "referral";
  if (/^(https?:\/\/|\/|[a-z0-9-]+\.[a-z]{2,})/.test(l) || l.includes("form") || ["ai score", "guide", "apex checkout"].some((w) => l.includes(w))) return "website_form";
  return "other";
}

// ── Test leads ───────────────────────────────────────────────────────────────

/** Andrew's mobile: any lead carrying it is a test. */
const TEST_PHONE = "2022518059";

export function isTestLead(row: { first_name?: string | null; last_name?: string | null; business_name?: string | null; email?: string | null; phone?: string | null }): boolean {
  const names = [row.first_name, row.last_name, row.business_name].map((v) => String(v || "").trim().toLowerCase());
  if (names.some((n) => /\btest\b/.test(n))) return true;
  const email = String(row.email || "").trim().toLowerCase();
  if (/@tegora\.(ai|io)$/.test(email)) return true;
  const digits = String(row.phone || "").replace(/\D/g, "");
  return !!digits && digits.endsWith(TEST_PHONE);
}

/**
 * Non-reversible key for "the same person" so the scorecard can count one
 * person once per offer: djb2 of the lowercased email, else of the last ten
 * phone digits. Null when the lead has neither. Not a secret, not reversible.
 */
export function personKey(email: unknown, phone: unknown): string | null {
  const e = String(email || "").trim().toLowerCase();
  const d = String(phone || "").replace(/\D/g, "");
  const s = e ? "e:" + e : d.length >= 7 ? "p:" + d.slice(-10) : "";
  if (!s) return null;
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0;
  return s[0] + h.toString(36);
}

// ── Header counts (pure) ─────────────────────────────────────────────────────

export interface SalesRow {
  id: string; received_at: string; source: string; source_tag: SourceTag; status: string;
  contacted_at: string | null; booked_at: string | null; appointment_at: string | null; appointment_flag: Flag | null;
  showed_at: string | null; won_at: string | null; first_job_value: number | null; monthly_recurring: number | null;
  lost_at: string | null; lost_from: string | null; offer_id: string | null; content_id: string | null;
  lineage: Lineage | null; test: boolean; merged_ids: string[];
  /** Same-person key (personKey); the scorecard counts a person once per offer. */
  person_key: string | null;
}
export interface HistoryRow { lead_id: string; from: string | null; to: string; at: string; by: string }

export interface HeaderCounts {
  new: number; contacted: number; booked: number; showed: number; wonThisMonth: number;
  showRate30: number | null; closeRate30: number | null;
}

const DAY = 86_400_000;
const inWindow = (iso: string | null, from: number, to: number) => {
  if (!iso) return false;
  const t = Date.parse(iso);
  return !Number.isNaN(t) && t >= from && t <= to;
};

/**
 * Board header numbers from the PII-free rows. Test leads are skipped.
 * Show rate (30 days) = showed ÷ booked whose appointment time (booked_at when
 * none) has passed in the last 30 days, excluding rescheduled.
 * Close rate (30 days) = won (among leads that showed) ÷ showed, both in the
 * last 30 days. Null when the denominator is 0.
 */
export function headerCounts(rows: SalesRow[], now = Date.now()): HeaderCounts {
  const live = rows.filter((r) => !r.test);
  const by = (st: string) => live.filter((r) => r.status === st).length;
  const d = new Date(now);
  const monthStart = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
  const from = now - 30 * DAY;
  const bookedPassed = live.filter((r) => r.booked_at && r.appointment_flag !== "rescheduled" && inWindow(r.appointment_at || r.booked_at, from, now)).length;
  const showed30 = live.filter((r) => inWindow(r.showed_at, from, now)).length;
  // Of those who showed, how many won: a win that never had an appointment
  // (a checkout straight from the site) is not a "close" and would push this past 100%.
  const won30 = live.filter((r) => r.showed_at && inWindow(r.won_at, from, now)).length;
  const rate = (n: number, dnm: number) => (dnm > 0 ? Math.round((n / dnm) * 1000) / 10 : null);
  return {
    new: by("new"), contacted: by("contacted"), booked: by("booked"), showed: by("showed"),
    wonThisMonth: live.filter((r) => inWindow(r.won_at, monthStart, now)).length,
    showRate30: rate(showed30, bookedPassed),
    closeRate30: rate(won30, showed30),
  };
}

// ── Stage writer (D1) ────────────────────────────────────────────────────────

export interface StageEnv {
  LEADS_DB: D1Database;
  CLIENT_ID: string;
}

export interface StageMove {
  id: string;
  /** Target stage. Omit for a flag-only or lineage-only edit. */
  to?: string;
  /** ISO time of the change; defaults to now. */
  at?: string;
  /** Signed-in email or auto:<system>. */
  by: string;
  appointmentAt?: string | null;
  flag?: Flag | null;
  firstJobValue?: number | null;
  monthlyRecurring?: number | null;
  reason?: string;
  offerId?: string | null;
  contentId?: string | null;
  meta?: Record<string, unknown>;
}

export interface StageLead {
  id: string; status: string; status_at: string | null; status_by: string | null;
  contacted_at: string | null; booked_at: string | null; appointment_at: string | null; appointment_flag: string | null;
  showed_at: string | null; won_at: string | null; first_job_value: number | null; monthly_recurring: number | null;
  lost_at: string | null; lost_from: string | null; offer_id: string | null; content_id: string | null;
}

export type StageResult =
  | { ok: true; changed: boolean; lead: StageLead }
  | { ok: false; error: "not_found" | "bad_stage" | "bad_flag" | "nothing" };

const STAGE_COLS = `id, status, status_at, status_by, contacted_at, booked_at, appointment_at, appointment_flag,
  showed_at, won_at, first_job_value, monthly_recurring, lost_at, lost_from, offer_id, content_id`;

export async function readStageLead(env: StageEnv, id: string): Promise<StageLead | null> {
  const r = await env.LEADS_DB.prepare(`SELECT ${STAGE_COLS} FROM leads WHERE id = ? AND client_id = ?`).bind(id, env.CLIENT_ID).first<StageLead>();
  return r || null;
}

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(/[$,\s]/g, ""));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
};

/**
 * One writer for every stage change (drag, dropdown, API, automation).
 * Validates the target, updates the lead's stage columns, and appends one
 * lead_stages row. Idempotent: a move to the stage the lead is already in,
 * with nothing else to change, is { ok: true, changed: false }.
 */
export async function moveStage(env: StageEnv, move: StageMove, opts: { disqualify?: boolean } = {}): Promise<StageResult> {
  const allowed = statusesFor(!!opts.disqualify);
  if (move.to !== undefined && !allowed.includes(move.to)) return { ok: false, error: "bad_stage" };
  if (move.flag !== undefined && move.flag !== null && !FLAGS.includes(move.flag)) return { ok: false, error: "bad_flag" };
  const cur = await readStageLead(env, move.id);
  if (!cur) return { ok: false, error: "not_found" };

  const at = move.at && /^\d{4}-\d{2}-\d{2}T/.test(move.at) ? move.at : new Date().toISOString();
  const by = String(move.by || "unknown").slice(0, 120);
  const sets: string[] = [];
  const binds: unknown[] = [];
  const meta: Record<string, unknown> = { ...(move.meta || {}) };
  const set = (col: string, v: unknown) => { sets.push(`${col} = ?`); binds.push(v); };

  const stageChanged = move.to !== undefined && move.to !== cur.status;
  if (stageChanged) {
    const to = move.to as string;
    set("status", to); set("status_at", at); set("status_by", by);
    if (to === "contacted" && !cur.contacted_at) set("contacted_at", at);
    if (to === "booked") {
      set("booked_at", at);
      // A fresh booking starts clean; a flag sent with the move still applies below.
      if (move.flag === undefined) set("appointment_flag", null);
    }
    if (to === "showed") set("showed_at", at);
    if (to === "won") set("won_at", at);
    if (to === "lost") { set("lost_at", at); set("lost_from", cur.status); meta.lostFrom = cur.status; }
    if (move.reason) meta.reason = String(move.reason).slice(0, 200);
  }
  if (move.appointmentAt !== undefined) {
    const a = move.appointmentAt && /^\d{4}-\d{2}-\d{2}T/.test(move.appointmentAt) ? move.appointmentAt.slice(0, 40) : null;
    if (a !== cur.appointment_at) { set("appointment_at", a); meta.appointmentAt = a; }
  }
  if (move.flag !== undefined && move.flag !== cur.appointment_flag) { set("appointment_flag", move.flag); meta.flag = move.flag; }
  if (move.firstJobValue !== undefined) {
    const v = num(move.firstJobValue);
    if (v !== cur.first_job_value) { set("first_job_value", v); meta.firstJobValue = v; }
  }
  if (move.monthlyRecurring !== undefined) {
    const v = num(move.monthlyRecurring);
    if (v !== cur.monthly_recurring) { set("monthly_recurring", v); meta.monthlyRecurring = v; }
  }
  if (move.offerId !== undefined) {
    const v = move.offerId ? String(move.offerId).slice(0, 80) : null;
    if (v !== cur.offer_id) { set("offer_id", v); meta.offerId = v; }
  }
  if (move.contentId !== undefined) {
    const v = move.contentId ? String(move.contentId).slice(0, 80) : null;
    if (v !== cur.content_id) { set("content_id", v); meta.contentId = v; }
  }
  if (!sets.length) return { ok: true, changed: false, lead: cur };

  const to = stageChanged ? (move.to as string) : cur.status;
  await env.LEADS_DB.batch([
    env.LEADS_DB.prepare(`UPDATE leads SET ${sets.join(", ")} WHERE id = ? AND client_id = ?`).bind(...binds, move.id, env.CLIENT_ID),
    env.LEADS_DB.prepare(`INSERT INTO lead_stages (lead_id, from_stage, to_stage, at, "by", meta) VALUES (?,?,?,?,?,?)`)
      .bind(move.id, cur.status, to, at, by, Object.keys(meta).length ? JSON.stringify(meta) : null),
  ]);
  const lead = (await readStageLead(env, move.id)) || cur;
  return { ok: true, changed: true, lead };
}

/** No-show / Rescheduled on a booked lead. Null clears it. Writes a history row with to = current stage. */
export function setFlag(env: StageEnv, id: string, flag: Flag | null, by: string): Promise<StageResult> {
  return moveStage(env, { id, flag, by });
}

/** Offer / content card on a lead, kept as history (meta.offerId / meta.contentId). */
export function setLineageFields(env: StageEnv, id: string, fields: { offerId?: string | null; contentId?: string | null }, by: string): Promise<StageResult> {
  return moveStage(env, { id, offerId: fields.offerId, contentId: fields.contentId, by });
}

// ── PII-free rows for the scorecard ──────────────────────────────────────────

export interface SalesRowsResult { since: string; rows: SalesRow[]; history: HistoryRow[] }

/**
 * Leads received since `since`, plus any lead with stage activity since then,
 * without names, emails, phones or notes.
 */
export async function salesRows(env: StageEnv, since: string): Promise<SalesRowsResult> {
  const { results } = await env.LEADS_DB.prepare(
    `SELECT id, received_at, source, status, first_name, last_name, business_name, email, phone, answers, lineage,
            contacted_at, booked_at, appointment_at, appointment_flag, showed_at, won_at, first_job_value, monthly_recurring,
            lost_at, lost_from, offer_id, content_id
       FROM leads
      WHERE client_id = ?
        AND (received_at >= ? OR id IN (SELECT lead_id FROM lead_stages WHERE at >= ?))
      ORDER BY received_at DESC LIMIT 5000`
  ).bind(env.CLIENT_ID, since, since).all();
  const rows: SalesRow[] = (results || []).map((r) => {
    const answers = (() => { try { return JSON.parse(String(r.answers || "{}")) as Record<string, string>; } catch { return {}; } })();
    const lineage = parseLineage(r.lineage);
    const n = (v: unknown) => (v === null || v === undefined ? null : Number(v));
    const s = (v: unknown) => (v === null || v === undefined ? null : String(v));
    return {
      id: String(r.id), received_at: String(r.received_at), source: String(r.source || ""),
      source_tag: sourceTag(r.source as string, lineage, answers, String(r.id)), status: String(r.status || "new"),
      contacted_at: s(r.contacted_at), booked_at: s(r.booked_at), appointment_at: s(r.appointment_at),
      appointment_flag: (s(r.appointment_flag) as Flag | null), showed_at: s(r.showed_at), won_at: s(r.won_at),
      first_job_value: n(r.first_job_value), monthly_recurring: n(r.monthly_recurring),
      lost_at: s(r.lost_at), lost_from: s(r.lost_from), offer_id: s(r.offer_id), content_id: s(r.content_id),
      lineage, test: isTestLead(r as Record<string, string | null>), person_key: personKey(r.email, r.phone),
      // No lead merging on this console (no merged_ids column): always empty.
      merged_ids: [],
    };
  });
  const ids = new Set(rows.map((r) => r.id));
  const hist = await env.LEADS_DB.prepare(
    `SELECT s.lead_id, s.from_stage, s.to_stage, s.at, s."by" FROM lead_stages s
       JOIN leads l ON l.id = s.lead_id
      WHERE l.client_id = ? AND s.at >= ? ORDER BY s.at ASC LIMIT 20000`
  ).bind(env.CLIENT_ID, since).all();
  const history: HistoryRow[] = (hist.results || [])
    .filter((h) => ids.has(String(h.lead_id)))
    .map((h) => ({ lead_id: String(h.lead_id), from: (h.from_stage as string | null) ?? null, to: String(h.to_stage), at: String(h.at), by: String(h.by) }));
  return { since, rows, history };
}

/** The whole board's header counts (every live lead, not the list's from/to filter). */
export async function boardCounts(env: StageEnv): Promise<HeaderCounts> {
  const { rows } = await salesRows(env, "2000-01-01T00:00:00Z");
  return headerCounts(rows);
}
