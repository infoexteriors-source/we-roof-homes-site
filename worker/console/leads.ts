/**
 * GET /api/leads          — the captured leads, newest first
 * PATCH /api/leads (id in body) or /api/leads/<id>   — Carlos marking one contacted / won / lost, or noting it
 *
 * Both FAIL CLOSED. This endpoint returns other people's names, email addresses
 * and phone numbers, so no verified session means no data — including when
 * Access is simply not configured yet, which is K&E's situation today. The
 * console renders its "sign-in not switched on" state from the 403 rather than
 * showing the list.
 *
 * Mirrors Certified ProBooks' implementation; the gate lives in accessAuth.ts.
 */
import { hasServiceToken, verifyAccess } from "./accessAuth";
import type { Env } from "./env";
import { listLeads, updateLead } from "./leadsDb";

// Tegora staff can SEE a client's leads but never work them. A lead's status is
// the client's to change: their bell clears only when they act, and status_by
// shows Tegora whether they followed up. Tegora's own console is the exception.
const STAFF = ["andrew@tegora.ai", "andrew.delgado@tegora.io"];
async function whoCanWrite(env: Env, request: Request): Promise<{ email: string | null; canWrite: boolean }> {
  const user = await verifyAccess(env, request);
  const email = user?.email ? user.email.toLowerCase() : null;
  const staff = !!email && (STAFF.includes(email) || email.endsWith("@tegora.ai"));
  // Andrew (2026-11-15): Tegora staff move leads too (signed in as themselves; every move records their email).
  return { email, canWrite: !!email && (staff || !staff) };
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

export async function handleLeads(env: Env, request: Request): Promise<Response> {
  if (!(await signedIn(env, request))) {
    return json(
      {
        error: "sign_in_required",
        message:
          "This list is only visible to signed-in users. If you are seeing this, " +
          "sign-in has not been switched on for this console yet.",
      },
      403
    );
  }

  const url = new URL(request.url);
  const leads = await listLeads(env, {
    from: url.searchParams.get("from") || undefined,
    to: url.searchParams.get("to") || undefined,
    status: url.searchParams.get("status") || undefined,
  });
  const who = await whoCanWrite(env, request);
  return json({ count: leads.length, leads, role: who.canWrite ? "writer" : "viewer" }, 200);
}

export async function handleLeadUpdate(env: Env, request: Request, id: string): Promise<Response> {
  if (!(await signedIn(env, request))) return json({ error: "sign_in_required" }, 403);
  let body: { id?: string; status?: string; ownerNote?: string; reason?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON body." }, 400);
  }
  return applyLeadPatch(env, request, decodeURIComponent(id), body);
}

/** PATCH /api/leads with { id, status?, ownerNote?, reason? }: what the shared Leads page sends. */
export async function handleLeadPatch(env: Env, request: Request): Promise<Response> {
  if (!(await signedIn(env, request))) return json({ error: "sign_in_required" }, 403);
  let body: { id?: string; status?: string; ownerNote?: string; reason?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON body." }, 400);
  }
  if (typeof body.id !== "string" || !body.id) return json({ error: "id required" }, 400);
  return applyLeadPatch(env, request, body.id, body);
}

async function applyLeadPatch(
  env: Env, request: Request, id: string, body: { status?: string; ownerNote?: string; reason?: string }
): Promise<Response> {
  const who = await whoCanWrite(env, request);
  if (!who.canWrite) {
    return json({ error: "view_only", message: "Only the business owner can change a lead." }, 403);
  }
  const ok = await updateLead(env, id, {
    status: body.status,
    ownerNote: body.ownerNote,
    reason: body.reason,
    by: who.email || undefined,
  });
  return ok ? json({ ok: true }, 200) : json({ error: "No such lead, or nothing to change." }, 404);
}
