// Closes held actions whose approval window has passed. Called by the hourly workflow. Admin only.
// An expired action is recorded as denied by the governance engine, so it can never be approved late.
import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";
import { approvalExpired, rows, now } from "../../shared/governanceEngine.ts";

const ACTOR = "Governance Engine (approval window expired)";
const BATCH = 500;

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

    const db = base44.asServiceRole.entities.ActionRecord;
    const at = now();
    const found = rows(await db.filter(
      { status: "pending_approval", approval_expires_at: { $exists: true, $lt: at } },
      { sort: "approval_expires_at", limit: BATCH }
    ));
    const expired = found.filter((r) => approvalExpired(r));

    const updates = expired.map((r) => {
      const reason = `Approval window closed at ${r.approval_expires_at} with no decision.`;
      return {
        id: r.id,
        status: "denied",
        decided_by: ACTOR,
        decided_date: at,
        decision_history: [...(r.decision_history || []), { actor: ACTOR, action: "expired", reason, timestamp: at }],
        reasons: [...(r.reasons || []), `${(r.reasons || []).length + 1}. [${at}] EXPIRED: ${reason} Action denied automatically; the agent must submit it again.`],
      };
    });
    if (updates.length) await db.bulkUpdate(updates);

    return Response.json({ expired: updates.length, has_more: found.length === BATCH, ids: updates.map((u) => u.id) });
  } catch (error) {
    return Response.json({ error: error.message || "Expiry sweep failed." }, { status: 500 });
  }
}