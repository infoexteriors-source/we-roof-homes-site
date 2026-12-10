import type { Env } from "./env";
import { accessEmail } from "./access";
import { listUploads } from "./uploads";

/**
 * /api/questions: the questions Tegora asks K&E, answered from the console.
 * Answers go straight into Tegora OS (the master record), over a service
 * binding, with this site's own key. That key only ever opens K&E's questions.
 *
 * Business answers (close rate, prices, capacity) are private, so this fails
 * closed: no verified sign-in, no questions.
 */
export const CLIENT = "weroof"; // Tegora OS slug
/** Who may answer, and attach photos (uploads.ts uses the same list). */
// Eric (owner), info@ (Malik and the office), and Andrew. Anyone else is refused even with a valid Access session.
export const ALLOWED = ["eric.nguyen@weroofhomes.com", "info@weroofhomes.com", "andrew@tegora.ai", "andrew.delgado@tegora.io"];

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function handleQuestions(env: Env, request: Request): Promise<Response> {
  const email = await accessEmail(request, ALLOWED);
  if (!email) return json({ error: "signin_required" }, 401);
  if (!env.TOS || !env.CONSOLE_TOKEN) return json({ error: "not_configured" }, 503);

  const init: RequestInit = { method: request.method, headers: { Authorization: `Bearer ${env.CONSOLE_TOKEN}`, "Content-Type": "application/json" } };
  if (request.method === "POST") {
    const body = (await request.json().catch(() => ({}))) as { id?: string; answer?: string };
    // Who answered is taken from the sign-in, never from the form.
    init.body = JSON.stringify({ id: String(body.id || ""), answer: String(body.answer || "").slice(0, 4000), by: email });
  } else if (request.method !== "GET") {
    return json({ error: "method not allowed" }, 405);
  }
  const r = await env.TOS.fetch(`https://tegora-os.internal/api/console/questions?client=${CLIENT}`, init);
  const text = await r.text();
  if (request.method === "POST" && r.ok) await alertAndrew(env, env.CONSOLE_TOKEN, init.body as string, email);
  return new Response(text, { status: r.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

/** Tell Andrew an answer arrived. Best effort: the answer is already saved in
 *  Tegora OS, so a mail failure is logged and never reaches K&E. Text only, and
 *  `from` a plain string: the send_email binding silently drops anything with
 *  an html part (notify.ts still sends one, a known bug). */
async function alertAndrew(env: Env, token: string, sent: string, by: string): Promise<void> {
  if (!env.EMAIL || !env.TOS) return;
  try {
    const { id, answer } = JSON.parse(sent) as { id: string; answer: string };
    const list = await env.TOS.fetch(`https://tegora-os.internal/api/console/questions?client=${CLIENT}`,
      { headers: { Authorization: `Bearer ${token}` } });
    const qs = ((await list.json()) as { questions?: { id: string; question: string; status: string }[] }).questions || [];
    const q = qs.find((x) => x.id === id);
    const open = qs.filter((x) => x.status === "sent").length;
    // Photos are uploaded before the answer is sent, so they are already in R2.
    const photos = await listUploads(env, "question", id).catch(() => []);
    const photoLine = photos.length
      ? `+${photos.length} photo${photos.length === 1 ? "" : "s"} (OK to use publicly: ${photos.some((p) => p.consent) ? "yes" : "no"})\n` +
        photos.map((p) => `  https://weroofhomes.com/api/uploads/file?key=${encodeURIComponent(p.key)}`).join("\n")
      : "";
    await env.EMAIL.send({
      to: "andrew@tegora.ai",
      from: "notifications@send.tegora.ai",
      subject: `We Roof Homes answered: ${(q?.question || "a question").slice(0, 70)}`,
      text: [`We Roof Homes answered a question in their console (${by}).`, "",
             `Q: ${q?.question || id}`, `A: ${answer}`, ...(photoLine ? ["", photoLine] : []), "",
             open ? `${open} still waiting.` : "All their questions are answered.", "",
             `Question id: ${id} · stored in Tegora OS (client_questions).`].join("\n"),
    });
  } catch (err) {
    console.error("answer alert failed", (err as Error).message);
  }
}
