/**
 * Cloudflare Access session verification.
 *
 * Used to guard anything holding other people's personal data — the leads list
 * above all. Three rules this is built around:
 *
 *  1. FAIL CLOSED. No valid session means no data, including when Access is
 *     misconfigured or the team domain is unset. An endpoint that leaks on
 *     misconfiguration is worse than one that is simply off.
 *  2. VERIFY THE SIGNATURE. Access sets Cf-Access-Jwt-Assertion, but a header
 *     is only trustworthy on a path Access actually covers. On a path it does
 *     not cover, anyone can send that header themselves. So the signature is
 *     checked against the team's public keys rather than trusting its presence.
 *  3. The bearer token stays, for our own scripts.
 */

import type { Env } from "./env";

interface Jwk { kid: string; kty: string; n: string; e: string; alg?: string }

const CERTS_TTL_MS = 60 * 60 * 1000;
// One cache entry per team domain (more than one is accepted during a rename).
const cachedCerts = new Map<string, { at: number; keys: Jwk[] }>();

function b64urlToBytes(s: string): Uint8Array {
  const pad = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(pad + "=".repeat((4 - (pad.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function certs(team: string): Promise<Jwk[]> {
  const hit = cachedCerts.get(team);
  if (hit && Date.now() - hit.at < CERTS_TTL_MS) return hit.keys;
  const res = await fetch(`https://${team}/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error(`certs ${res.status}`);
  const body = (await res.json()) as { keys?: Jwk[] };
  const keys = body.keys || [];
  cachedCerts.set(team, { at: Date.now(), keys });
  return keys;
}

/** Keys of every accepted team, merged. A team whose keys can't be fetched (an
 *  old name just after a rename) is skipped; its earlier tokens were signed by
 *  the same account keys, which the current name still publishes. */
async function allCerts(teams: string[]): Promise<Jwk[]> {
  const out: Jwk[] = [];
  for (const t of teams) {
    try { out.push(...(await certs(t))); } catch { /* skip this name */ }
  }
  return out;
}

export interface AccessUser { email: string }

/**
 * Returns the signed-in user, or null. Null always means "show nothing".
 */
export async function verifyAccess(env: Env, request: Request): Promise<AccessUser | null> {
  // ACCESS_TEAM_DOMAIN may list several team domains, comma-separated, so the
  // sign-in address can be renamed without locking anyone out. Keep the list
  // to names we own: an abandoned name could be registered by someone else.
  const teams = (env.ACCESS_TEAM_DOMAIN || "").split(",").map((t) => t.trim()).filter(Boolean);
  const token =
    request.headers.get("Cf-Access-Jwt-Assertion") ||
    (request.headers.get("Cookie") || "").match(/CF_Authorization=([^;]+)/)?.[1] ||
    "";
  // Keys come only from ACCESS_KEYS_FROM: the name(s) we hold now. An old name
  // stays accepted as an issuer (its unexpired cookies were signed by the same
  // account keys), but is never a key source, since anyone could register it.
  const keyFrom = String((env as { ACCESS_KEYS_FROM?: string }).ACCESS_KEYS_FROM || "")
    .split(",").map((t) => t.trim()).filter(Boolean);
  if (!teams.length || !token) return null;

  const parts = token.split(".");
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[0]))) as { kid?: string };
    const payload = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[1]))) as {
      aud?: string | string[]; exp?: number; iss?: string; email?: string;
    };

    if (!payload.exp || payload.exp * 1000 < Date.now()) return null;
    const team = teams.find((t) => payload.iss === `https://${t}`);
    if (!team) return null;

    // Checked when configured: without it, a token minted for any other app in
    // the same Access team would be accepted here.
    const wantAud = (env.ACCESS_AUD || "").trim();
    if (wantAud) {
      const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
      if (!aud.includes(wantAud)) return null;
    }

    const jwk = (await allCerts(keyFrom.length ? keyFrom : teams)).find((k) => k.kid === header.kid);
    if (!jwk) return null;

    const key = await crypto.subtle.importKey(
      "jwk",
      { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const ok = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      key,
      b64urlToBytes(parts[2]),
      new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
    );
    if (!ok) return null;

    return { email: payload.email || "signed-in user" };
  } catch {
    return null;
  }
}

/** True for our own scripts calling with the bearer token. */
export function hasServiceToken(env: Env, request: Request): boolean {
  const expected = (env.LEADS_TOKEN || "").trim();
  if (!expected) return false;
  return (request.headers.get("Authorization") || "") === `Bearer ${expected}`;
}
