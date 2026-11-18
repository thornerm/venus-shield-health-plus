// Approves or denies an action held for approval. Admin only.
// Rules: the action must still be pending, an admin cannot decide their own request,
// and approval is refused once the approval window has closed (denial is still allowed).
import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";
import { approvalExpired, now } from "../../shared/governanceEngine.ts";

const fail = (error, status) => Response.json({ error }, { status });

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return fail("Unauthorized", 401);
    if (user.role !== "admin") return fail("Only an admin can approve or deny an action.", 403);

    const { record_id, decision, reason } = await req.json().catch(() => ({}));
    if (!record_id || !["approved", "denied"].includes(decision)) {
      return fail("record_id and a decision of approved or denied are required.", 400);
    }

    const rec = await base44.entities.ActionRecord.get(record_id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!rec) return fail("Action not found.", 404);
    if (rec.status !== "pending_approval") return fail(`This action is already ${rec.status.replace(/_/g, " ")}.`, 409);

    const email = String(user.email || "").toLowerCase();
    if (email && String(rec.requested_by || "").toLowerCase().includes(`<${email}>`)) {
      return fail("You cannot decide your own request. Another admin must review it.", 403);
    }
    if (decision === "approved" && approvalExpired(rec)) {
      return fail("The approval window has closed. This action can only be denied; the agent must submit it again.", 409);
    }

    const at = now();
    const actor = `${user.full_name || user.email} <${user.email}>`;
    const note = String(reason || "").slice(0, 500);
    const verb = decision === "approved" ? "Approved" : "Denied";
    const trace = `${(rec.reasons || []).length + 1}. [${at}] REVIEW: ${verb} by ${actor}.${decision === "approved" ? " Released for a single execution." : ""}${note ? ` Note: ${note}` : ""}`;

    const record = await base44.entities.ActionRecord.update(rec.id, {
      status: decision,
      decided_by: actor,
      decided_date: at,
      decision_history: [...(rec.decision_history || []), { actor, action: decision, reason: note, timestamp: at }],
      reasons: [...(rec.reasons || []), trace],
    });
    return Response.json({ record });
  } catch (error) {
    return fail(error.message || "Decision failed.", 500);
  }
}