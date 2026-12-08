import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { listAll } from '../../shared/listAll.ts';

const DAY = 86400000;
const iso = (d) => d.toISOString().slice(0, 10);

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const now = new Date();
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

    const [bindings, agents] = await Promise.all([
      listAll(base44.asServiceRole.entities.AgentPolicyBinding),
      listAll(base44.asServiceRole.entities.Agent),
    ]);
    const agentById = new Map(agents.map((a) => [a.id, a]));

    const notifications = [];
    const updates = [];
    const tasks = [];
    let watched = 0;
    let notified = 0;
    let escalated = 0;

    for (const b of bindings) {
      if (!b.expires_date || b.status !== 'bound') continue;
      if (b.renewal_status === 'renewed' || b.renewal_status === 'escalated') continue;

      const expires = new Date(`${b.expires_date}T00:00:00Z`);
      if (Number.isNaN(expires.getTime())) continue;

      const daysLeft = Math.round((expires - today) / DAY);
      if (daysLeft > 30) continue;

      watched += 1;
      const agent = agentById.get(b.agent_id) || {};
      const ownerName = agent.owner_name || 'Unassigned owner';
      const ownerEmail = agent.owner_email || '';
      const managerName = agent.manager_name || ownerName;
      const managerEmail = agent.manager_email || ownerEmail;
      const window = daysLeft >= 0 ? `in ${daysLeft} day(s)` : `${Math.abs(daysLeft)} day(s) ago`;
      const base = {
        agent_id: b.agent_id,
        agent_name: b.agent_name,
        binding_id: b.id,
        policy_code: b.policy_code,
        status: 'unread',
      };

      // 1. First pass: notify the agent's owner, then wait 7 days for action.
      if (b.renewal_status !== 'notified') {
        notifications.push({
          ...base,
          title: `Policy renewal due: ${b.policy_code} · ${b.agent_name}`,
          message: `${b.policy_title} expires ${b.expires_date} (${window}). Renew the binding or re-attest; with no action in 7 days this escalates to ${managerName} and a renewal task is opened.`,
          category: 'binding_expiry',
          severity: daysLeft <= 7 ? 'critical' : 'warning',
          recipient_name: ownerName,
          recipient_email: ownerEmail,
          recipient_role: 'owner',
        });
        updates.push({ id: b.id, renewal_status: 'notified', notified_date: iso(today) });
        notified += 1;
        continue;
      }

      // 2. Second pass: seven days with no renewal means escalation.
      const notifiedAt = b.notified_date ? new Date(`${b.notified_date}T00:00:00Z`) : today;
      const waited = Math.round((today - notifiedAt) / DAY);
      if (waited < 7) continue;

      notifications.push({
        ...base,
        title: `Escalated: ${b.policy_code} on ${b.agent_name} is unrenewed`,
        message: `${ownerName} was notified on ${b.notified_date} and no renewal was recorded. ${b.policy_title} expires ${b.expires_date} (${window}). A renewal task is now assigned to ${managerName}.`,
        category: 'escalation',
        severity: 'critical',
        recipient_name: managerName,
        recipient_email: managerEmail,
        recipient_role: 'manager',
      });
      tasks.push({
        title: `Renew ${b.policy_code} · ${b.agent_name}`,
        description: `Owner approval for ${b.policy_title} expires ${b.expires_date}. Escalated after 7 days without a recorded renewal. Confirm the control still matches how the agent is deployed, then record the renewal on the binding.`,
        assignee_name: managerName,
        assignee_email: managerEmail,
        due_date: b.expires_date,
        priority: daysLeft <= 7 ? 'high' : 'medium',
        status: 'open',
        binding_id: b.id,
        agent_id: b.agent_id,
        agent_name: b.agent_name,
        policy_code: b.policy_code,
        escalated_date: iso(today),
      });
      updates.push({ id: b.id, renewal_status: 'escalated', escalated_date: iso(today) });
      escalated += 1;
    }

    if (notifications.length) await base44.asServiceRole.entities.Notification.bulkCreate(notifications);
    if (updates.length) await base44.asServiceRole.entities.AgentPolicyBinding.bulkUpdate(updates);
    if (tasks.length) await base44.asServiceRole.entities.RenewalTask.bulkCreate(tasks);

    return Response.json({
      date: iso(today),
      watched,
      notified,
      escalated,
      notifications_created: notifications.length,
      tasks_created: tasks.length,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}