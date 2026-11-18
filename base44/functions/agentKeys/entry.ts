// Lists, issues and revokes runtime API keys. Admin only.
// The plaintext key is returned once, at creation. Only its SHA-256 hash is stored.
import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";
import { rows, now } from "../../shared/governanceEngine.ts";
import { hashApiKey, evaluateKeyAuthorization } from "../../shared/agentKeyAuth.ts";

// Uses the same check as the enforce endpoint, so the console flag and the runtime refusal cannot disagree.
const keyState = (k) => (k.status !== "active" ? "revoked" : evaluateKeyAuthorization(k).authorized ? "active" : "expired");

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

function generateKey() {
  let out = "";
  while (out.length < 40) {
    const bytes = crypto.getRandomValues(new Uint8Array(64));
    for (const b of bytes) {
      if (b < 248 && out.length < 40) out += ALPHABET[b % 62];
    }
  }
  return `vs_live_${out}`;
}

// Never returns key_hash.
const publicKey = (k) => ({
  id: k.id, agent_id: k.agent_id, label: k.label || "", key_prefix: k.key_prefix, status: k.status, state: keyState(k),
  issued_by: k.issued_by || "", created_date: k.created_date, last_used_at: k.last_used_at || null,
  expires_at: k.expires_at || null, revoked_at: k.revoked_at || null, revoked_by: k.revoked_by || null,
});

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role !== "admin") return Response.json({ error: "Only an admin can manage runtime keys." }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const keys = base44.entities.AgentApiKey;

    if (body.action === "list") {
      const found = rows(await keys.filter({}, { sort: "-created_date", limit: 200 }));
      return Response.json({ keys: found.map(publicKey) });
    }

    if (body.action === "create") {
      const agentId = String(body.agent_id || "").trim();
      if (!agentId) return Response.json({ error: "agent_id is required" }, { status: 400 });
      const days = Number(body.expires_in_days || 0);
      if (!Number.isInteger(days) || days < 0 || days > 365) {
        return Response.json({ error: "expires_in_days must be a whole number from 0 to 365" }, { status: 400 });
      }
      const agent = rows(await base44.entities.ShieldAgent.filter({ agent_id: agentId }))[0];
      if (!agent) return Response.json({ error: `No agent found with id "${agentId}".` }, { status: 404 });
      if (agent.is_active === false || agent.review_status !== "reviewed") {
        const state = agent.is_active === false ? "revoked" : String(agent.review_status || "not approved").replace(/_/g, " ");
        return Response.json({ error: `Runtime keys can only be issued for a reviewed, active passport. ${agent.name} is ${state}.` }, { status: 409 });
      }
      const full = generateKey();
      const record = await keys.create({
        agent_id: agentId,
        label: String(body.label || "").slice(0, 80),
        key_prefix: full.slice(0, 12),
        key_hash: await hashApiKey(full),
        status: "active",
        issued_by: user.email || "",
        expires_at: days > 0 ? new Date(Date.now() + days * 86400000).toISOString() : null,
      });
      return Response.json({ key: full, record: publicKey(record) });
    }

    if (body.action === "revoke") {
      if (!body.key_id) return Response.json({ error: "key_id is required" }, { status: 400 });
      const existing = await keys.get(body.key_id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!existing) return Response.json({ error: "Key not found." }, { status: 404 });
      if (existing.status === "revoked") return Response.json({ error: "This key is already revoked." }, { status: 409 });
      const updated = await keys.update(existing.id, { status: "revoked", revoked_at: now(), revoked_by: user.email || "" });
      return Response.json({ record: publicKey(updated) });
    }

    return Response.json({ error: "Unknown action. Use list, create or revoke." }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message || "Key operation failed." }, { status: 500 });
  }
}