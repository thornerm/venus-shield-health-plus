// Runtime governance verdict for a signed-in user (Evaluate Action sandbox).
import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";
import { evaluateGovernance, buildActionRecordPayload, rows } from "../../shared/governanceEngine.ts";

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
    const agent_id = text(body.agent_id, 120);
    const action_type = text(body.action_type, 80);
    const target_system = text(body.target_system, 120);
    if (!agent_id || !action_type || !target_system) {
      return Response.json({ error: "agent_id, action_type and target_system are required." }, { status: 400 });
    }

    const agent = rows(await base44.entities.ShieldAgent.filter({ agent_id }))[0];
    if (!agent) return Response.json({ error: `No governed agent found with id "${agent_id}".` }, { status: 404 });

    const policies = rows(await base44.entities.ShieldPolicy.filter({ is_active: true }));
    const requester = `${user.full_name || "Unknown user"} <${user.email || ""}>`.trim();
    const action = {
      action_type,
      target_system,
      amount_usd: Number(body.amount_usd || 0),
      params: body.params || {},
      environment: body.environment || "prod",
    };

    const result = evaluateGovernance({ agent, policies, action, requester });
    // The autonomy ratchet belongs to the key-authenticated runtime (enforce): a console
    // evaluation must never change a live passport.
    const recordResult = { ...result, downgrade: false, newAuto: result.prevAuto };
    if (result.downgrade) {
      recordResult.reasons = result.reasons.map((line) =>
        line.includes("RATCHET")
          ? line.replace(/RATCHET: .*$/, "RATCHET: The autonomy ratchet applies to the agent runtime only; this console evaluation left the passport unchanged.")
          : line
      );
    }
    const record = await base44.entities.ActionRecord.create(
      buildActionRecordPayload({ agent, action, result: recordResult, source: "ui", requestedBy: requester })
    );

    return Response.json({
      record,
      decision: result.decision,
      reason: result.verdictReason,
      blast_radius_score: record.blast_radius_score,
      reversibility: record.reversibility,
      policyMatches: result.matchedList,
      decisivePolicy: result.decisivePolicy,
    });
  } catch (error) {
    return Response.json({ error: error.message || "Evaluation failed." }, { status: 500 });
  }
}