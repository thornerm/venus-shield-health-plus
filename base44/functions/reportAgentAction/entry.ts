// Post-execution action reporting. Agents, an MCP proxy or an SDK call this AFTER an action ran.
//   POST /functions/reportAgentAction
//   Authorization: Bearer <agent api key>
//   { action_type, target_system, amount_usd?, params?, environment?, source?, detail? }
// Nothing is gated here: the record is written as executed, so the activity feed holds every
// action an agent takes, whether it passed through enforce first or not.
import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";
import {
  computeBlastRadius, isExfiltration, reversibilityFor, generateRequestUid, rows, now,
} from "../../shared/governanceEngine.ts";
import { authenticateAgentKey } from "../../shared/agentKeyAuth.ts";

const json = (body, status = 200) => Response.json(body, { status });
const SOURCES = ["mcp-proxy", "sdk", "runtime", "orchestrator"];
const ENVIRONMENTS = ["dev", "staging", "prod"];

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
    const detail = typeof body.detail === "string" ? body.detail.trim().slice(0, 500) : "";

    const agent = rows(await db.ShieldAgent.filter({ agent_id: key.agent_id }))[0];
    if (!agent) return json({ error: `Agent ${key.agent_id} not found` }, 404);

    const at = now();
    const environment = ENVIRONMENTS.includes(body.environment) ? body.environment : "prod";
    const source = SOURCES.includes(body.source) ? body.source : "runtime";
    const exfil = isExfiltration(actionType, targetSystem, params);
    const blast = computeBlastRadius({ action_type: actionType, target_system: targetSystem, amount_usd: amount, params });

    const record = await db.ActionRecord.create({
      agent_id: agent.agent_id,
      agent_name: agent.name,
      action_type: actionType,
      target_system: targetSystem,
      amount_usd: amount,
      params,
      request_uid: generateRequestUid("ACT"),
      environment,
      decision: "allow",
      status: "executed",
      requested_by: `agent:${agent.agent_id}`,
      source,
      blast_radius_score: blast,
      reversibility: reversibilityFor(actionType, blast, exfil),
      policy_matches: [],
      financial_limit_mode: agent.financial_limit_mode || "approval_threshold",
      decided_by: "Agent report (post-execution)",
      decided_date: at,
      alert_owner: false,
      autonomy_downgraded: false,
      previous_autonomy_level: agent.autonomy_level,
      new_autonomy_level: agent.autonomy_level,
      reasons: [
        `1. [${at}] REPORT: Action reported as performed by agent ${agent.agent_id}. No pre-action gate was applied.`,
        ...(detail ? [`2. [${at}] DETAIL: ${detail}`] : []),
      ],
    });
    await db.AgentApiKey.update(key.id, { last_used_at: at });

    return json({ logged: true, evaluation_id: record.id, request_uid: record.request_uid }, 201);
  } catch (error) {
    return json({ error: error.message || "Reporting failed." }, 500);
  }
}