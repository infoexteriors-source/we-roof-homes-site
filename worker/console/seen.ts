import { verifyAccess } from "./accessAuth";
import type { Env } from "./env";

/**
 * The console's account + notification APIs (shared console template).
 *   POST /api/seen { section }  this signed-in viewer opened What's next / Goals / Rankings
 *   GET  /api/seen               this viewer's last-opened times, for the bell
 *   GET  /api/seen/me            who is signed in (for the account menu)
 *   GET  /api/seen/prefs         this viewer's notification settings
 *   POST /api/seen/prefs         save them
 * The email always comes from the verified Access sign-in (FAILS CLOSED), never
 * from the page. Receipts and settings live in Tegora OS (/api/console/seen and
 * /api/console/prefs), reached with this console's own token.
 */
const CLIENT = "weroof";
const TOKEN_VAR = "CONSOLE_TOKEN";
const SECTIONS = ["whatsnext", "goals", "rankings"];

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function handleSeen(env: Env, request: Request): Promise<Response> {
  const user = await verifyAccess(env, request);
  if (!user) return json({ error: "sign_in_required" }, 403);
  const path = new URL(request.url).pathname.replace(/\/+$/, "");
  if (path === "/api/seen/me") return json({ email: user.email });
  const e = env as unknown as { TOS?: { fetch: typeof fetch } } & Record<string, unknown>;
  const token = String(e[TOKEN_VAR] || "");
  if (!e.TOS || !token) return json({ error: "not_configured" }, 503);
  const auth = { Authorization: `Bearer ${token}` };
  const who = `client=${CLIENT}&email=${encodeURIComponent(user.email)}`;
  try {
    if (path === "/api/seen/prefs") {
      const url = `https://tegora-os.internal/api/console/prefs?${who}`;
      const r = request.method === "POST"
        ? await e.TOS.fetch(url, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: await request.text() })
        : await e.TOS.fetch(url, { headers: auth });
      return json(await r.json().catch(() => ({ ok: false })), r.ok ? 200 : 502);
    }
    if (path !== "/api/seen") return json({ error: "not_found" }, 404);
    const base = `https://tegora-os.internal/api/console/seen?client=${CLIENT}`;
    if (request.method === "POST") {
      const body = (await request.json().catch(() => ({}))) as { section?: string };
      const section = String(body.section || "");
      if (!SECTIONS.includes(section)) return json({ error: "bad_section" }, 400);
      const r = await e.TOS.fetch(base, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ email: user.email, section }) });
      return json(await r.json().catch(() => ({ ok: false })), r.ok ? 200 : 502);
    }
    if (request.method === "GET") {
      const r = await e.TOS.fetch(`${base}&email=${encodeURIComponent(user.email)}`, { headers: auth });
      if (!r.ok) return json({ error: "upstream", status: r.status }, 502);
      return json(await r.json());
    }
  } catch {
    return json({ error: "upstream" }, 502);
  }
  return json({ error: "method_not_allowed" }, 405);
}
