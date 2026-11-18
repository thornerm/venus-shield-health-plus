import { daysSince } from '@/lib/format';

export const RULES = [
  { id: 'R-01', severity: 'critical', rule: 'PHI-capable agent without a human-oversight policy', requirement: 'NIST GOVERN · HIPAA 164.308(a)(1)', source: 'PRD §16' },
  { id: 'R-02', severity: 'critical', rule: 'Agent unowned for more than 7 days — escalate to COO', requirement: 'Accountability', source: 'PRD §8, B3' },
  { id: 'R-03', severity: 'warning', rule: 'Agent not attested in 90 days', requirement: 'NIST MANAGE · ISO 42001', source: 'PRD §16' },
  { id: 'R-04', severity: 'critical', rule: 'Subprocessor or LLM provider without a BAA', requirement: 'HIPAA 164.502(e), 164.504(e)', source: 'PRD §9' },
  { id: 'R-05', severity: 'info', rule: 'ONC HTI-1 template applies only to ONC-certified products', requirement: 'ONC HTI-1', source: 'PRD §9' },
  { id: 'R-06', severity: 'info', rule: 'Colorado templates apply only to developers and deployers of high-risk AI', requirement: 'Colorado SB 26-189', source: 'PRD §9' },
  { id: 'R-07', severity: 'warning', rule: 'PHI-capable agent without a PHI-in-prompt binding', requirement: 'HIPAA 164.502(e)', source: 'PROPOSED' },
  { id: 'R-08', severity: 'warning', rule: 'Approved policy has no agent bound to it', requirement: 'NIST GOVERN', source: 'PROPOSED' },
  { id: 'R-09', severity: 'warning', rule: 'Connector stale for more than 24 hours', requirement: 'NIST MAP', source: 'PROPOSED (PRD §9 24h detection)' },
  { id: 'R-10', severity: 'critical', rule: 'Agent depends on a vendor with no BAA and PHI-adjacent data', requirement: 'HIPAA 164.504(e)', source: 'PROPOSED' },
  { id: 'R-11', severity: 'warning', rule: 'Evidence item expired before pack generation', requirement: 'NIST MEASURE', source: 'PROPOSED' },
  { id: 'R-12', severity: 'info', rule: 'Questionnaire inside 5 days with open needs-input items', requirement: 'Review window', source: 'PROPOSED' },
];

const severityRank = { critical: 0, warning: 1, info: 2 };

export function hasBinding(bindings, agentId, policyCode) {
  return bindings.some((b) => b.agent_id === agentId && b.policy_code === policyCode && b.status === 'bound');
}

export function computeFlags({ agents = [], bindings = [], vendors = [], connectors = [], policies = [], evidence = [], questionnaires = [], items = [] }) {
  const flags = [];

  for (const agent of agents) {
    if (agent.status === 'retired') continue;

    if (agent.phi_capable && !hasBinding(bindings, agent.id, 'P-3')) {
      flags.push({
        key: `R-01-${agent.id}`, rule: 'R-01', severity: 'critical', subject: agent.name,
        detail: 'PHI-capable agent has no bound human-oversight policy.',
        meta: `${agent.platform} · ${agent.owner_name || 'unowned'}`,
      });
    }

    const unownedDays = daysSince(agent.unowned_since);
    if (unownedDays !== null && unownedDays > 7) {
      flags.push({
        key: `R-02-${agent.id}`, rule: 'R-02', severity: 'critical', subject: agent.name,
        detail: `Unowned for ${unownedDays} days — escalation to the COO is due.`,
        meta: agent.platform,
      });
    }

    const attestedDays = daysSince(agent.last_attested_date);
    if (agent.last_attested_date === null || agent.last_attested_date === undefined || attestedDays === null) {
      if (agent.unowned_since === null || agent.unowned_since === undefined) {
        flags.push({ key: `R-03-${agent.id}`, rule: 'R-03', severity: 'warning', subject: agent.name, detail: 'Never attested. No dated attestation record exists.', meta: agent.platform });
      }
    } else if (attestedDays > 90) {
      flags.push({ key: `R-03-${agent.id}`, rule: 'R-03', severity: 'warning', subject: agent.name, detail: `Last attested ${attestedDays} days ago (limit 90).`, meta: agent.platform });
    }

    if (agent.phi_capable && !hasBinding(bindings, agent.id, 'P-6')) {
      flags.push({
        key: `R-07-${agent.id}`, rule: 'R-07', severity: 'warning', subject: agent.name,
        detail: 'PHI-capable agent has no PHI-in-prompt control binding.', meta: agent.platform,
      });
    }
  }

  for (const vendor of vendors) {
    const missingBaa = vendor.baa_status === 'none' || vendor.baa_status === 'in_review';
    if (missingBaa && (vendor.phi_access || vendor.category === 'llm_provider')) {
      flags.push({
        key: `R-04-${vendor.id}`, rule: 'R-04', severity: 'critical', subject: vendor.name,
        detail: `BAA ${vendor.baa_status === 'none' ? 'not executed' : 'still in review'} for a ${vendor.category.replace('_', ' ')} with PHI exposure.`,
        meta: `risk ${vendor.risk_score}`,
      });
    }
    if (vendor.baa_status === 'none' && (vendor.linked_agent_names || []).length) {
      flags.push({
        key: `R-10-${vendor.id}`, rule: 'R-10', severity: 'critical', subject: vendor.name,
        detail: `No BAA, but ${vendor.linked_agent_names.length} agent(s) depend on this vendor.`,
        meta: vendor.linked_agent_names.slice(0, 2).join(', '),
      });
    }
  }

  for (const connector of connectors) {
    const staleDays = daysSince(connector.stale_since || connector.last_sync_at);
    if (connector.status === 'stale' || (staleDays !== null && staleDays > 1)) {
      flags.push({
        key: `R-09-${connector.id}`, rule: 'R-09', severity: 'warning', subject: connector.name,
        detail: `Register may be stale since ${staleDays} day(s) ago. Failing connectors never fail silently.`,
        meta: connector.platform,
      });
    }
  }

  for (const policy of policies) {
    if (policy.status !== 'approved' && policy.status !== 'delivered') continue;
    const bound = bindings.some((b) => b.policy_id === policy.id && b.status === 'bound');
    if (!bound) {
      flags.push({ key: `R-08-${policy.id}`, rule: 'R-08', severity: 'warning', subject: policy.title, detail: 'Approved policy has no agent bound to it.', meta: policy.code });
    }
  }

  for (const item of evidence) {
    if (item.status !== 'expired') continue;
    flags.push({ key: `R-11-${item.id}`, rule: 'R-11', severity: 'warning', subject: item.title, detail: 'Evidence expired; refresh before the next pack generation.', meta: item.type });
  }

  for (const questionnaire of questionnaires) {
    const due = questionnaire.due_date ? Math.ceil((new Date(questionnaire.due_date) - Date.now()) / 86400000) : null;
    if (due !== null && due >= 0 && due <= 5) {
      const openInput = items.filter((i) => i.questionnaire_id === questionnaire.id && i.status === 'needs_input').length;
      if (openInput > 0) {
        flags.push({ key: `R-12-${questionnaire.id}`, rule: 'R-12', severity: 'warning', subject: questionnaire.hospital_name, detail: `${openInput} question(s) still need client input with ${due} day(s) to deadline.`, meta: 'review window' });
      }
    }
  }

  return flags.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);
}