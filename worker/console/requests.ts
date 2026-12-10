import { verifyAccess } from "./accessAuth";
import type { Env } from "./env";
import { notifyChangeRequest } from "./notify";

/**
 * Change requests from Eric, submitted on /updates.
 *
 * Same shape as the lead handler: write to KV first and unconditionally,
 * notify second. A request that only lives in a text message gets lost — this
 * gives it an id and a timestamp.
 */

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status, headers: { "Content-Type": "application/json" },
  });
}

function clean(v: unknown, max = 4000): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export interface ChangeRequest {
  receivedAt: string;
  message: string;
  where: string;
  priority: string;
  name: string;
  status: string;
  /** Photos the client said they are attaching (uploaded right after, to R2). */
  photos?: number;
}

export async function handleRequest(env: Env, request: Request): Promise<Response> {
  let body: { message?: string; where?: string; priority?: string; name?: string; website?: string; photos?: number };
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON body." }, 400); }

  // Honeypot — the page is noindex but bots still find forms.
  if (clean(body.website)) return json({ ok: true });

  const message = clean(body.message, 4000);
  if (message.length < 3) return json({ error: "Tell us what you'd like changed." }, 400);

  const receivedAt = new Date().toISOString();
  const record: ChangeRequest = {
    receivedAt,
    message,
    where: clean(body.where, 200),
    priority: clean(body.priority, 40) || "Nice to have",
    name: clean(body.name, 120) || "We Roof Homes",
    status: "new",
    photos: Math.max(0, Math.min(10, Math.floor(Number(body.photos) || 0))),
  };

  // The id is the KV key without its prefix: photos are filed under it in R2.
  const id = `${receivedAt}:${crypto.randomUUID().slice(0, 8)}`;
  const key = `request:${id}`;
  try {
    await env.STORE.put(key, JSON.stringify(record));
  } catch (err) {
    console.error("KV write failed", (err as Error).message);
    return json({ error: "Couldn't save that. Please try again." }, 500);
  }

  // Best effort. The request is already safe in KV, so a failed notification
  // must never show Eric an error.
  await notifyChangeRequest(env, record, id);

  return json({ ok: true, id, ref: refOf(id) });
}

/** Token-protected readback of everything Eric has asked for. */
export async function handleRequestsList(env: Env, request: Request): Promise<Response> {
  if (!env.REQUESTS_TOKEN) return new Response("Not found", { status: 404 });
  if ((request.headers.get("Authorization") || "") !== `Bearer ${env.REQUESTS_TOKEN}`) {
    return json({ error: "Unauthorized" }, 401);
  }

  const list = await env.STORE.list({ prefix: "request:", limit: 200 });
  const requests = await Promise.all(
    list.keys.reverse().map((k) => env.STORE.get(k.name, "json"))
  );
  return json({ count: requests.length, requests: requests.filter(Boolean) }, 200);
}

/** "2026-10-16T03:12:44.123Z:1a2b3c4d" → "R-1A2B3C4D": short enough to say on a call. */
export const refOf = (id: string) => "R-" + id.slice(-8).toUpperCase();

/**
 * GET /api/requests/mine: the history on the console's Requests page, newest
 * first (shared console template). FAILS CLOSED: only for a verified Access sign-in.
 */
export async function handleMyRequests(env: Env, request: Request): Promise<Response> {
  if (!(await verifyAccess(env, request))) return new Response(JSON.stringify({ error: "sign_in_required" }), { status: 403, headers: { "Content-Type": "application/json" } });
  const list = await env.STORE.list({ prefix: "request:", limit: 1000 });
  const keys = list.keys.map((k) => k.name).sort().reverse().slice(0, 200);
  const rows = await Promise.all(keys.map(async (name) => {
    const r = (await env.STORE.get(name, "json")) as Record<string, unknown> | null;
    if (!r) return null;
    const id = name.slice("request:".length);
    return { id, ref: refOf(id), receivedAt: r.receivedAt, message: r.message, where: r.where || "", priority: r.priority || "", status: r.status || "new", photos: r.photos || 0 };
  }));
  return new Response(JSON.stringify({ requests: rows.filter(Boolean) }), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
}
