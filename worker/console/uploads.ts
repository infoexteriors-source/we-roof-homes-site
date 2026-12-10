import type { Env } from "./env";
import { accessEmail } from "./access";
import { ALLOWED, CLIENT } from "./questions";

/**
 * /api/uploads: photos K&E attaches to a photo question or a change request.
 *
 * Stored in a PRIVATE R2 bucket (weroof-console-uploads, no r2.dev URL, never
 * public). Photos are of customers' homes, so every route fails closed: no
 * verified Access sign-in from the allow-list, nothing in or out.
 *
 * The browser has already re-encoded each photo to JPEG (max 2000 px), which
 * strips EXIF and GPS. The Worker still refuses anything that isn't a JPEG.
 *
 *   POST /api/uploads?kind=question|request&parent=<id>&consent=0|1   body: image/jpeg
 *   GET  /api/uploads?kind=&parent=                                    list
 *   GET  /api/uploads/file?key=                                        the photo itself
 */
const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PER_PARENT = 10;
const KINDS = ["question", "request"] as const;
type Kind = (typeof KINDS)[number];
const PARENT_RE = /^[A-Za-z0-9:._-]{1,64}$/;
const KEY_RE = /^(question|request)\/[A-Za-z0-9:._-]{1,64}\/[0-9TZ:.-]{1,40}-[0-9a-f]{6}\.jpg$/;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

/** The photos a question or request already has, newest last. */
export async function listUploads(env: Env, kind: Kind, parent: string) {
  if (!env.UPLOADS) return [];
  const out = await env.UPLOADS.list({ prefix: `${kind}/${parent}/`, limit: 100, include: ["customMetadata"] } as R2ListOptions);
  return out.objects.map((o) => ({
    key: o.key, size: o.size, uploaded: o.uploaded.toISOString(),
    uploadedBy: o.customMetadata?.uploadedBy || "", consent: o.customMetadata?.consent === "1",
  }));
}

/** Does this parent exist for K&E, and may it take photos? */
async function parentAllowed(env: Env, kind: Kind, parent: string): Promise<boolean> {
  if (kind === "request") return (await env.STORE.get(`request:${parent}`)) !== null;
  if (!env.TOS || !env.CONSOLE_TOKEN) return false;
  const r = await env.TOS.fetch(`https://tegora-os.internal/api/console/questions?client=${CLIENT}`,
    { headers: { Authorization: `Bearer ${env.CONSOLE_TOKEN}` } });
  if (!r.ok) return false;
  const qs = ((await r.json()) as { questions?: { id: string; field?: string | null }[] }).questions || [];
  // Only questions we marked as photo questions (client_questions.field = 'photos').
  return qs.some((q) => q.id === parent && q.field === "photos");
}

export async function handleUploads(env: Env, request: Request, url: URL): Promise<Response> {
  const email = await accessEmail(request, ALLOWED);
  if (!email) return json({ error: "signin_required" }, 401);
  if (!env.UPLOADS) return json({ error: "not_configured" }, 503);

  if (url.pathname === "/api/uploads/file") {
    if (request.method !== "GET") return json({ error: "method not allowed" }, 405);
    const key = url.searchParams.get("key") || "";
    if (!KEY_RE.test(key) || key.includes("..")) return json({ error: "bad key" }, 400);
    const obj = await env.UPLOADS.get(key);
    if (!obj) return json({ error: "not found" }, 404);
    return new Response(obj.body, {
      headers: {
        "Content-Type": "image/jpeg", "Content-Length": String(obj.size),
        "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
        "Content-Disposition": "inline", "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }
  if (url.pathname !== "/api/uploads") return json({ error: "not found" }, 404);

  const kind = url.searchParams.get("kind") as Kind;
  const parent = url.searchParams.get("parent") || "";
  if (!KINDS.includes(kind) || !PARENT_RE.test(parent) || parent.includes("..")) return json({ error: "bad kind or parent" }, 400);
  if (!(await parentAllowed(env, kind, parent))) return json({ error: "photos_not_allowed_here" }, 403);

  if (request.method === "GET") return json({ uploads: await listUploads(env, kind, parent) });
  if (request.method !== "POST") return json({ error: "method not allowed" }, 405);

  const type = (request.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  if (type !== "image/jpeg") return json({ error: "Photos must be JPEG." }, 415);
  const declared = Number(request.headers.get("Content-Length") || "0");
  if (declared > MAX_BYTES) return json({ error: "That photo is over 10 MB." }, 413);
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (!bytes.length || bytes.length > MAX_BYTES) return json({ error: "That photo is empty or over 10 MB." }, 413);
  // JPEG magic number, so a renamed file of another type is refused.
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return json({ error: "Photos must be JPEG." }, 415);

  if ((await listUploads(env, kind, parent)).length >= MAX_PER_PARENT) {
    return json({ error: `Up to ${MAX_PER_PARENT} photos each.` }, 409);
  }
  const hex = [...crypto.getRandomValues(new Uint8Array(3))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const key = `${kind}/${parent}/${new Date().toISOString()}-${hex}.jpg`;
  await env.UPLOADS.put(key, bytes, {
    httpMetadata: { contentType: "image/jpeg" },
    customMetadata: { uploadedBy: email, consent: url.searchParams.get("consent") === "1" ? "1" : "0", kind, parent },
  });
  return json({ ok: true, key, size: bytes.length }, 201);
}
