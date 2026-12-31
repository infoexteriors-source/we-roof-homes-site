/**
 * Verify a Cloudflare Access sign-in properly: signature against the team's
 * published keys, issuer, expiry, and an allowed email. A header that is only
 * present proves nothing, because anyone can send one. Fails closed: anything
 * unexpected returns null.
 */
// Every team domain we accept, so the sign-in address can be renamed without
// locking anyone out. Keep it to names we own: an abandoned name could be
// registered by someone else and used to sign look-alike tokens.
// Keys come only from the name we hold now. An old name above stays accepted as
// an issuer for its unexpired cookies, but is never a key source.
const ACCESS_KEY_TEAMS = ["https://tegora.cloudflareaccess.com"];
const ACCESS_TEAMS = ["https://wispy-bread-522a.cloudflareaccess.com", "https://tegora.cloudflareaccess.com"];

type Jwk = JsonWebKey & { kid?: string };
const certCache = new Map<string, { at: number; keys: Jwk[] }>();

async function accessKeys(team: string): Promise<Jwk[]> {
  const hit = certCache.get(team);
  if (hit && Date.now() - hit.at < 3600_000) return hit.keys;
  const r = await fetch(`${team}/cdn-cgi/access/certs`);
  if (!r.ok) throw new Error(`Access certs: HTTP ${r.status}`);
  const { keys } = (await r.json()) as { keys: Jwk[] };
  certCache.set(team, { at: Date.now(), keys });
  return keys;
}

/** Keys of every accepted team, merged. A team whose keys can't be fetched (an
 *  old name just after a rename) is skipped; its earlier tokens were signed by
 *  the same account keys, which the current name still publishes. */
async function allAccessKeys(): Promise<Jwk[]> {
  const out: Jwk[] = [];
  for (const t of ACCESS_KEY_TEAMS) {
    try { out.push(...(await accessKeys(t))); } catch { /* skip this name */ }
  }
  return out;
}

const b64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

export async function accessEmail(request: Request, allowedEmails: string[], allowedDomains: string[] = []): Promise<string | null> {
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token) return null;
  const [h, p, sig] = token.split(".");
  if (!h || !p || !sig) return null;
  try {
    const header = JSON.parse(new TextDecoder().decode(b64url(h)));
    const claims = JSON.parse(new TextDecoder().decode(b64url(p)));
    const team = ACCESS_TEAMS.find((t) => claims.iss === t);
    if (!team) return null;
    if (header.alg !== "RS256") return null;
    const jwk = (await allAccessKeys()).find((k) => k.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64url(sig), new TextEncoder().encode(`${h}.${p}`)))) return null;
    if (typeof claims.exp !== "number" || claims.exp * 1000 < Date.now()) return null;
    const email = String(claims.email || "").toLowerCase();
    return allowedEmails.includes(email) || allowedDomains.some((d) => email.endsWith("@" + d)) ? email : null;
  } catch {
    return null;
  }
}
