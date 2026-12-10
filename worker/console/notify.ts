import type { Env } from "./env";

/**
 * Emails a change request to Andrew. Best effort only — the request is already
 * in KV by the time this runs, so a failure must never reach the client.
 */

const TEAL = "#0C8C88";
const NAVY = "#0B2A43";

function esc(s: string): string {
  return s.replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));
}

function when(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-US", {
      timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short",
    }) + " ET";
  } catch { return iso; }
}

export async function notifyChangeRequest(
  env: Env,
  r: { receivedAt: string; message: string; where: string; priority: string; name: string; photos?: number },
  id = ""
): Promise<boolean> {
  if (!env.EMAIL) {
    console.error("EMAIL binding missing — change request is in KV only");
    return false;
  }

  const subject = `We Roof Homes change request (${r.priority}): ${r.message.slice(0, 60)}`;
  const text = [
    `${r.name} asked for a change on the We Roof Homes console.`,
    ``,
    `Priority: ${r.priority}`,
    r.where ? `Where: ${r.where}` : ``,
    `Received: ${when(r.receivedAt)}`,
    ``,
    r.message,
    // The photos upload a moment after this email; the link lists them (sign-in needed).
    r.photos ? `\n+${r.photos} photo${r.photos === 1 ? "" : "s"}: https://weroofhomes.com/api/uploads?kind=request&parent=${encodeURIComponent(id)}` : ``,
  ].filter(Boolean).join("\n");

  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#F5FBFA;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:${NAVY}">
  <div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #E7ECEF;border-radius:12px;overflow:hidden">
    <div style="background:${NAVY};padding:18px 24px">
      <p style="margin:0;color:${TEAL};font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:700">Change request &middot; ${esc(r.priority)}</p>
      <p style="margin:6px 0 0;color:#fff;font-size:20px;font-weight:700">${esc(r.name)}</p>
    </div>
    <div style="padding:20px 24px">
      ${r.where ? `<p style="margin:0 0 12px;color:#475569;font-size:14px">Where: <strong style="color:${NAVY}">${esc(r.where)}</strong></p>` : ""}
      <p style="margin:0;font-size:16px;line-height:1.55;white-space:pre-wrap">${esc(r.message)}</p>
      <p style="margin:16px 0 0;color:#8794AC;font-size:13px">Received ${esc(when(r.receivedAt))}</p>
    </div>
  </div>
</body></html>`;

  try {
    await env.EMAIL.send({
      to: env.REQUESTS_NOTIFY_TO || "andrew@tegora.ai",
      // Text only, from a plain string: the send_email binding silently drops any
      // message with an html part (memory: feedback_cf_email_html_drop).
      from: "notifications@send.tegora.ai",
      subject, text,
    });
    return true;
  } catch (err) {
    console.error("Change request email failed", (err as Error).message);
    return false;
  }
}
