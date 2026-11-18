// Runtime enforcement. Agents, an MCP proxy or an SDK call this BEFORE an action runs.
//   POST /functions/enforce
//   Authorization: Bearer <agent api key>
//   { action_type, target_system, amount_usd?, params?, environment?, source? }
// There is no user here: the agent key is the credential and records are attributed to agent:<id>.
import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";
import { evaluateGovernance, buildActionRecordPayload, rows, now } from "../../shared/governanceEngine.ts";
import { authenticateAgentKey } from "../../shared/agentKeyAuth.ts";

const json = (body, status = 200) => Response.json(body, { status });
const API_VERDICT = { allow: "allow", approval_required: "approval_required", blocked: "block" };
const SOURCES = ["mcp-proxy", "sdk", "runtime"];
const ENVIRONMENTS = ["dev", "staging", "prod"];
const STATUS_URL = "/functions/enforceStatus";

// Null when the passport may act at runtime, otherwise why it may not.
function passportProblem(agent) {
  if (agent.is_active === false) return "revoked";
  if (agent.review_status !== "reviewed") return String(agent.review_status || "not approved").replace(/_/g, " ");
  if (agent.passport_expires_at && new Date(agent.passport_expires_at) <= new Date()) return "expired";
  return null;
}

export default async function (req) {
  try {
    if (req.method !== "POST") return json({ error: "POST only" }, 405);
    const db = createClientFromRequest(req).asServiceRole.entities;

    const auth = await authenticateAgentKey(req, db);
    if (auth.error) return json({ error: auth.error }, auth.status);
    const key = auth.key;

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return json({ error: "Body must be JSON" }, 400);
    if (body.agent_id && body.agent_id !== key.agent_id) {
      return json({ error: `This key belongs to agent ${key.agent_id}, not ${body.agent_id}` }, 403);
    }
    const actionType = String(body.action_type || "").trim();
    const targetSystem = String(body.target_system || "").trim();
    if (!actionType || !targetSystem || actionType.length > 200 || targetSystem.length > 200) {
      return json({ error: "action_type and target_system are required (max 200 characters each)" }, 400);
    }
    const amount = Number(body.amount_usd ?? 0);
    if (!Number.isFinite(amount) || amount < 0) return json({ error: "amount_usd must be a non-negative number" }, 400);
    const params = body.params ?? {};
    if (typeof params !== "object" || Array.isArray(params) || JSON.stringify(params).length > 10000) {
      return json({ error: "params must be a JSON object under 10,000 characters" }, 400);
    }

    const agent = rows(await db.ShieldAgent.filter({ agent_id: key.agent_id }))[0];
    if (!agent) return json({ error: `Agent ${key.agent_id} not found` }, 404);

    const requestedBy = `agent:${key.agent_id}`;
    const source = SOURCES.includes(body.source) ? body.source : "runtime";
    const action = {
      action_type: actionType,
      target_system: targetSystem,
      amount_usd: amount,
      params,
      environment: ENVIRONMENTS.includes(body.environment) ? body.environment : "prod",
    };

    const problem = passportProblem(agent);
    let result;
    if (problem) {
      const reason = `Agent passport is ${problem}; runtime actions are not permitted until it is active.`;
      result = {
        decision: "blocked", status: "blocked", blast: 5, reversibility: "irreversible",
        matchedList: [], decisivePolicy: null, financialLimitMode: agent.financial_limit_mode || "approval_threshold",
        alertOwner: true, downgrade: false, prevAuto: agent.autonomy_level, newAuto: agent.autonomy_level,
        reasons: [`1. [${now()}] PASSPORT: ${reason}`], blockReason: reason, verdictReason: reason,
      };
    } else {
      const policies = rows(await db.ShieldPolicy.filter({ is_active: true }));
      result = evaluateGovernance({ agent, policies, action, requester: requestedBy });
    }

    const record = await db.ActionRecord.create(buildActionRecordPayload({ agent, action, result, source, requestedBy }));
    if (result.downgrade) await db.ShieldAgent.update(agent.id, { autonomy_level: "restricted" });
    await db.AgentApiKey.update(key.id, { last_used_at: now() });

    return json({
      verdict: API_VERDICT[result.decision],
      evaluation_id: record.id,
      reason: result.verdictReason,
      matched_policies: result.matchedList,
      blast_radius: record.blast_radius_score,
      reversibility: record.reversibility,
      approval_expires_at: record.approval_expires_at || null,
      trace: result.reasons,
      status_url: STATUS_URL,
    }, result.decision === "approval_required" ? 202 : 200);
  } catch (error) {
    return json({ error: error.message || "Enforcement failed." }, 500);
  }
}