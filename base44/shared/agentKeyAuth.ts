// Runtime key authentication, shared by enforce, enforceStatus and agentKeys.
import { rows } from "./governanceEngine.ts";

export const KEY_DENIED = "Invalid or revoked API key";
export const KEY_EXPIRED = "API key expired";
export const KEY_BAD_EXPIRY = "Invalid key expiration";

// SHA-256 hex digest: the only form of a key this app stores.
export async function hashApiKey(rawKey) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(rawKey));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Fails closed: a missing, revoked, expired or unreadable-expiry key is refused.
export function evaluateKeyAuthorization(key, nowMs = Date.now()) {
  if (!key || key.status !== "active") return { authorized: false, status: 401, error: KEY_DENIED };
  const raw = key.expires_at;
  if (raw === null || raw === undefined || raw === "") return { authorized: true };
  const expiresAt = new Date(raw).getTime();
  if (!Number.isFinite(expiresAt)) return { authorized: false, status: 401, error: KEY_BAD_EXPIRY };
  if (expiresAt <= nowMs) return { authorized: false, status: 401, error: KEY_EXPIRED };
  return { authorized: true };
}

// Returns { key } for a valid Bearer agent key, otherwise { error, status }.
export async function authenticateAgentKey(req, db) {
  const header = req.headers.get("authorization") || "";
  const rawKey = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!rawKey) return { error: "Missing Authorization: Bearer <agent api key>", status: 401 };
  const key = rows(await db.AgentApiKey.filter({ key_hash: await hashApiKey(rawKey) }))[0];
  const authz = evaluateKeyAuthorization(key);
  return authz.authorized ? { key } : { error: authz.error, status: authz.status };
}