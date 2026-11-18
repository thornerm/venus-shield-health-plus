// Polled by an agent while its action is held for human approval.
//   POST /functions/enforceStatus
//   Authorization: Bearer <agent api key>
//   { evaluation_id }
import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";
import { approvalExpired } from "../../shared/governanceEngine.ts";
import { authenticateAgentKey } from "../../shared/agentKeyAuth.ts";

const json = (body, status = 200) => Response.json(body, { status });
const STATUS = { pending_approval: "pending", approved: "approved", denied: "denied", blocked: "blocked", executed: "executed" };

export default async function (req) {
  try {
    if (req.method !== "POST") return json({ error: "POST only" }, 405);
    const db = createClientFromRequest(req).asServiceRole.entities;

    const auth = await authenticateAgentKey(req, db);
    if (auth.error) return json({ error: auth.error }, auth.status);

    const body = await req.json().catch(() => ({}));
    if (!body.evaluation_id || typeof body.evaluation_id !== "string") return json({ error: "evaluation_id required" }, 400);

    const evaluation = await db.ActionRecord.get(body.evaluation_id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!evaluation) return json({ error: "Evaluation not found" }, 404);
    // An agent may only read its own evaluations.
    if (evaluation.agent_id !== auth.key.agent_id) return json({ error: "Forbidden" }, 403);

    const history = evaluation.decision_history || [];
    const last = history.length ? history[history.length - 1] : null;
    const expired = evaluation.status === "pending_approval" && approvalExpired(evaluation);

    return json({
      status: expired ? "expired" : STATUS[evaluation.status] || evaluation.status,
      evaluation_id: evaluation.id,
      approval_expires_at: evaluation.approval_expires_at || null,
      decided_by: evaluation.decided_by || null,
      decided_at: evaluation.decided_date || null,
      reason: last?.reason || null,
    });
  } catch (error) {
    return json({ error: error.message || "Status lookup failed." }, 500);
  }
}