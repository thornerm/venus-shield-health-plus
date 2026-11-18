const DAY = 86400000;

export function computeScorecard(agents, policies, records) {
  const n = agents.length || 1;
  const pct = (c) => Math.round((c / n) * 100);
  const activePolicies = policies.filter((p) => p.is_active);
  const pending = records.filter((r) => r.status === 'pending_approval');
  const overdue = pending.filter((r) => r.approval_expires_at && new Date(r.approval_expires_at) < new Date());
  const controls = [
    { id: 'owner', label: 'Every agent has a named owner', score: pct(agents.filter((a) => a.owner_email).length), detail: 'Accountability for each agent passport.' },
    { id: 'systems', label: 'Systems are restricted per agent', score: pct(agents.filter((a) => (a.systems || []).length).length), detail: 'Agents can only act on authorized systems.' },
    { id: 'prohibited', label: 'Prohibited actions defined', score: pct(agents.filter((a) => (a.prohibited_actions || []).length).length), detail: 'Explicit deny list on the passport.' },
    { id: 'limits', label: 'Financial limit mode set', score: pct(agents.filter((a) => a.financial_limit_mode).length), detail: 'Approval threshold or hard cap on spend.' },
    { id: 'autonomy', label: 'No agent runs at full autonomy', score: pct(agents.filter((a) => a.autonomy_level !== 'full').length), detail: 'Full autonomy skips human review of material actions.' },
    { id: 'blockpolicy', label: 'A blocking policy is active', score: activePolicies.some((p) => p.required_decision === 'blocked') ? 100 : 0, detail: 'At least one active policy can block outright.' },
    { id: 'approvals', label: 'Approvals are handled on time', score: pending.length ? Math.round(((pending.length - overdue.length) / pending.length) * 100) : 100, detail: `${overdue.length} of ${pending.length} pending approvals are past their deadline.` },
  ];
  const overall = Math.round(controls.reduce((s, c) => s + c.score, 0) / controls.length);
  return { controls, overall };
}

export function deriveAlerts(records, agents) {
  const out = [];
  const nowMs = Date.now();
  for (const r of records) {
    if (r.decision === 'blocked') out.push({ id: r.id + 'b', severity: 'critical', kind: 'Blocked action', agent: r.agent_name, title: `${r.action_type} on ${r.target_system} blocked`, detail: (r.reasons || []).find((x) => x.includes('VIOLATION') || x.includes('POLICY BLOCK'))?.replace(/^\d+\. \[[^\]]+\] /, '') || 'Blocked by governance.', at: r.created_date });
    if (r.status === 'pending_approval') {
      const late = r.approval_expires_at && new Date(r.approval_expires_at).getTime() < nowMs;
      out.push({ id: r.id + 'p', severity: late ? 'critical' : 'medium', kind: late ? 'Approval overdue' : 'Awaiting approval', agent: r.agent_name, title: `${r.action_type} on ${r.target_system} held`, detail: `Amount $${Number(r.amount_usd || 0).toLocaleString()}. Needs a human decision.`, at: r.created_date });
    }
    if (r.autonomy_downgraded) out.push({ id: r.id + 'd', severity: 'high', kind: 'Autonomy ratchet', agent: r.agent_name, title: `Autonomy lowered ${r.previous_autonomy_level} to ${r.new_autonomy_level}`, detail: 'Triggered by a blocked action.', at: r.created_date });
  }
  for (const a of agents) {
    if (a.review_status && a.review_status !== 'reviewed') out.push({ id: a.id + 'r', severity: 'low', kind: 'Passport review', agent: a.name, title: `Passport is ${a.review_status.replace(/_/g, ' ')}`, detail: 'Passport housekeeping.', at: a.updated_date });
  }
  const rank = { critical: 0, high: 1, medium: 2, low: 3 };
  return out.sort((x, y) => rank[x.severity] - rank[y.severity] || new Date(y.at) - new Date(x.at));
}

export function violationTrend(records, days = 14) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const buckets = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(start.getTime() - i * DAY);
    buckets.push({ key: d.toDateString(), day: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), blocked: 0, approval: 0, allowed: 0 });
  }
  for (const r of records) {
    const b = buckets.find((x) => x.key === new Date(r.created_date).toDateString());
    if (!b) continue;
    if (r.decision === 'blocked') b.blocked++;
    else if (r.decision === 'approval_required') b.approval++;
    else b.allowed++;
  }
  return buckets;
}

export function agentPerformance(agents, records) {
  return agents.map((a) => {
    const rs = records.filter((r) => r.agent_id === a.agent_id);
    const count = (d) => rs.filter((r) => r.decision === d).length;
    const total = rs.length;
    const decided = rs.filter((r) => r.decided_date && r.status !== 'executed');
    const avgBlast = total ? rs.reduce((s, r) => s + (r.blast_radius_score || 1), 0) / total : 0;
    return {
      id: a.id, name: a.name, autonomy: a.autonomy_level, total,
      allowed: count('allow'), approval: count('approval_required'), blocked: count('blocked'),
      cleanRate: total ? Math.round((count('allow') / total) * 100) : null,
      avgBlast: avgBlast.toFixed(1),
      resolved: decided.length,
      spend: rs.filter((r) => r.status === 'executed' || r.status === 'approved').reduce((s, r) => s + Number(r.amount_usd || 0), 0),
    };
  });
}