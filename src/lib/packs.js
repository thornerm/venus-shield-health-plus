export const REQUIREMENTS = [
  { key: 'HIPAA-164.308(a)(1)', label: 'HIPAA risk analysis — AI systems and subprocessors', framework: 'HIPAA', policyCodes: ['P-1', 'P-2', 'P-3', 'P-4'] },
  { key: 'HIPAA-164.502(e)', label: 'BAA and permitted disclosure for AI vendors', framework: 'HIPAA', policyCodes: ['P-2', 'P-6'] },
  { key: 'HIPAA-164.504(e)', label: 'Subprocessor BAA obligations', framework: 'HIPAA', policyCodes: ['P-2'] },
  { key: 'HIPAA-164.316(b)(2)', label: 'Six-year documentation retention', framework: 'HIPAA', policyCodes: ['P-4'] },
  { key: 'NIST-GOVERN', label: 'AI governance, ownership and oversight', framework: 'NIST AI RMF', policyCodes: ['P-1', 'P-3'] },
  { key: 'NIST-MAP', label: 'AI inventory, context and data mapping', framework: 'NIST AI RMF', policyCodes: ['P-1', 'P-5'] },
  { key: 'NIST-MEASURE', label: 'Model evaluation, bias and monitoring', framework: 'NIST AI RMF', policyCodes: ['P-5'] },
  { key: 'NIST-MANAGE', label: 'Change, incident and remediation management', framework: 'NIST AI RMF', policyCodes: ['P-4', 'P-5'] },
  { key: 'TX-HB149', label: 'Texas TRAIGA disclosure and prohibited use', framework: 'Texas TRAIGA', policyCodes: ['A-3'] },
  { key: 'CO-SB26-189', label: 'Colorado high-risk AI risk-management readiness', framework: 'Colorado (2027)', policyCodes: ['A-2'] },
  { key: 'AB3030', label: 'California AB 3030 patient-communication disclosure', framework: 'California AB 3030', policyCodes: ['A-1'] },
];

const latest = (dates) => {
  const valid = dates.filter(Boolean).sort();
  return valid.length ? valid[valid.length - 1] : null;
};

export function buildPackRows({ agents = [], bindings = [], policies = [], evidence = [] }) {
  const rows = [];
  for (const req of REQUIREMENTS) {
    for (const code of req.policyCodes) {
      const policy = policies.find((p) => p.code === code);
      if (!policy) continue;
      const boundAgents = bindings
        .filter((b) => b.policy_id === policy.id && b.status === 'bound')
        .map((b) => b.agent_name);
      const reqEvidence = evidence.filter(
        (e) => (e.requirement_refs || []).includes(req.key) || (e.policy_id && e.policy_id === policy.id)
      );
      const expired = reqEvidence.filter((e) => e.status === 'expired');
      const covered = boundAgents.length > 0 && reqEvidence.length > 0 && expired.length === 0;
      rows.push({
        requirement: req.label,
        requirement_key: req.key,
        framework: req.framework,
        policy: `${policy.code} ${policy.title} (${policy.current_version})`,
        policy_status: policy.status,
        agents: boundAgents.length ? `${boundAgents.length} bound${boundAgents.length <= 2 ? `: ${boundAgents.join(', ')}` : ''}` : 'none bound',
        evidence: reqEvidence.length ? reqEvidence.map((e) => e.title).slice(0, 2).join('; ') + (reqEvidence.length > 2 ? ` +${reqEvidence.length - 2}` : '') : 'NO EVIDENCE',
        last_reviewed: latest([policy.last_reviewed_date, ...reqEvidence.map((e) => e.last_reviewed_date)]),
        status: covered ? 'current' : expired.length ? 'expired' : 'gap',
      });
    }
  }
  return rows;
}

export function summarizePack(rows) {
  const gaps = rows.filter((r) => r.status !== 'current').length;
  const coverage = rows.length ? Math.round(((rows.length - gaps) / rows.length) * 100) : 0;
  return { rows: rows.length, gaps, coverage };
}