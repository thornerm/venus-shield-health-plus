import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const iso = (d) => d.toISOString().slice(0, 10);

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const { evidence_item_id } = await req.json().catch(() => ({}));
    if (!evidence_item_id) return Response.json({ error: 'evidence_item_id is required' }, { status: 400 });

    const item = await base44.asServiceRole.entities.EvidenceItem.get(evidence_item_id).catch((e) =>
      e.status === 404 ? null : Promise.reject(e)
    );
    if (!item) return Response.json({ error: 'Evidence item not found' }, { status: 404 });

    const agentById = item.agent_id
      ? await base44.asServiceRole.entities.Agent.get(item.agent_id).catch((e) =>
          e.status === 404 ? null : Promise.reject(e)
        )
      : null;
    const agentByName =
      !agentById && item.agent_name
        ? (await base44.asServiceRole.entities.Agent.filter({ name: item.agent_name }, { limit: 1 })).items[0] || null
        : null;
    const agent = agentById || agentByName;

    const inProgress = await base44.asServiceRole.entities.Questionnaire.filter(
      { status: 'in_progress' },
      { limit: 1 }
    );
    let questionnaire = inProgress.items[0] || null;
    if (!questionnaire) {
      const intake = await base44.asServiceRole.entities.Questionnaire.filter({ status: 'intake' }, { limit: 1 });
      questionnaire = intake.items[0] || null;
    }
    if (!questionnaire) {
      const first = await base44.asServiceRole.entities.Questionnaire.list({ limit: 1 });
      questionnaire = first.items[0] || null;
    }

    const ownerName = agent?.owner_name || item.agent_name || 'Agent owner';
    const ownerEmail = agent?.owner_email || '';

    await base44.asServiceRole.entities.EvidenceItem.update(item.id, {
      review_status: 'pending_verification',
      verification_owner: ownerName,
      missing_requirements: [],
    });

    await base44.asServiceRole.entities.Notification.create({
      title: `Final verification: ${item.title}`,
      message: `${item.title} from ${item.vendor_name || 'a vendor'} meets every criterion in ${questionnaire?.title || 'the active questionnaire'}${(item.requirement_refs || []).length ? ` (requirements ${(item.requirement_refs || []).join(', ')})` : ''}. Confirm it still matches how ${item.agent_name || 'the agent'} is deployed, then it can enter the evidence pack.`,
      category: 'evidence_verification',
      severity: 'info',
      recipient_name: ownerName,
      recipient_email: ownerEmail,
      recipient_role: 'owner',
      agent_id: item.agent_id || '',
      agent_name: item.agent_name || '',
      evidence_item_id: item.id,
      status: 'unread',
    });

    return Response.json({ notified: ownerName, agent: item.agent_name || '', review_status: 'pending_verification', date: iso(new Date()) });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}