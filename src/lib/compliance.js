import { base44 } from '@/api/base44Client';
import { isoDate } from '@/lib/format';

const E = base44.entities;
const rows = (r) => r?.rows || [];
const total = (r) => rows(r).reduce((s, x) => s + x.count, 0);
const sumOf = (r, key, values) => rows(r).filter((x) => values.includes(x[key])).reduce((s, x) => s + x.count, 0);

// Each control is counted on the server. `passed` of `total` records meet the standard.
export async function loadControls() {
  const cutoff = isoDate(new Date(Date.now() - 90 * 86400000));
  const live = { status: { $ne: 'retired' } };
  const [agents, owned, attested, phiPage, vendors, policies, evidence, reg, regChecked, passports] = await Promise.all([
    E.Agent.count(live),
    E.Agent.count({ ...live, owner_name: { $nin: [null, ''] } }),
    E.Agent.count({ ...live, last_attested_date: { $gte: cutoff } }),
    E.Agent.filter({ ...live, phi_capable: true }, { limit: 500 }),
    E.Vendor.aggregate({ query: { $or: [{ phi_access: true }, { category: 'llm_provider' }] }, groupBy: 'baa_status' }),
    E.Policy.aggregate({ query: { is_addon: { $ne: true } }, groupBy: 'status' }),
    E.EvidenceItem.aggregate({ groupBy: 'status' }),
    E.RegulatoryItem.count({}),
    E.RegulatoryItem.count({ date_checked: { $gte: cutoff } }),
    E.ShieldAgent.aggregate({ query: { is_active: true }, groupBy: 'review_status' }),
  ]);
  const phiIds = (phiPage.items || phiPage).map((a) => a.id);
  const overseen = phiIds.length
    ? Math.min(phiIds.length, await E.AgentPolicyBinding.count({ policy_code: 'P-3', status: 'bound', agent_id: { $in: phiIds } }))
    : 0;

  return [
    { id: 'oversight', label: 'Human oversight on PHI-capable agents', standard: 'HIPAA 164.308(a)(1) · NIST GOVERN', weight: 3, passed: overseen, total: phiIds.length, to: '/register',
      fix: (n) => `Bind the human-oversight policy (P-3) to ${n} PHI-capable agent(s).`, empty: 'Register your agents and mark which are PHI-capable.' },
    { id: 'baa', label: 'BAAs executed with PHI vendors and LLM providers', standard: 'HIPAA 164.502(e), 164.504(e)', weight: 3, passed: sumOf(vendors, 'baa_status', ['signed', 'not_required']), total: total(vendors), to: '/vendors',
      fix: (n) => `Execute a BAA with ${n} vendor(s) that touch PHI or host a model.`, empty: 'Add your subprocessors and LLM providers with their BAA status.' },
    { id: 'ownership', label: 'Every agent has a named owner', standard: 'Accountability · NIST GOVERN', weight: 2, passed: owned, total: agents, to: '/register',
      fix: (n) => `Assign a named owner to ${n} agent(s).`, empty: 'Register your agents with a named owner.' },
    { id: 'attestation', label: 'Agents attested in the last 90 days', standard: 'NIST MANAGE · ISO 42001', weight: 2, passed: attested, total: agents, to: '/register',
      fix: (n) => `Record a current attestation for ${n} agent(s).`, empty: 'Register your agents and record their attestations.' },
    { id: 'policies', label: 'Core policies approved by a named owner', standard: 'NIST GOVERN · HIPAA 164.316', weight: 2, passed: sumOf(policies, 'status', ['approved', 'delivered']), total: total(policies), to: '/policies',
      fix: (n) => `Move ${n} policy(ies) through owner approval.`, empty: 'Add your core policy templates to the policy library.' },
    { id: 'evidence', label: 'Evidence items current', standard: 'NIST MEASURE', weight: 2, passed: sumOf(evidence, 'status', ['current']), total: total(evidence), to: '/evidence',
      fix: (n) => `Refresh or supply ${n} expired or missing evidence item(s).`, empty: 'Add evidence items so they can be tracked for expiry.' },
    { id: 'regulatory', label: 'Regulatory sources checked in the last 90 days', standard: 'Regulatory crosswalk', weight: 1, passed: regChecked, total: reg, to: '/regulatory',
      fix: (n) => `Record a primary-source check on ${n} regulatory row(s).`, empty: 'Add the regulations that apply to you to the regulatory tracker.' },
    { id: 'passports', label: 'Runtime agent passports reviewed', standard: 'Runtime governance', weight: 1, passed: sumOf(passports, 'review_status', ['reviewed']), total: total(passports), to: '/runtime-governance',
      fix: (n) => `Review ${n} agent passport(s) that are pending, expired or need attention.`, empty: 'Register a runtime agent passport.' },
  ].map((c) => {
    const pct = c.total ? Math.round((c.passed / c.total) * 100) : null;
    const status = pct === null ? 'not_assessed' : pct === 100 ? 'compliant' : pct >= 70 ? 'partial' : 'non_compliant';
    return { ...c, pct, status, recommendation: pct === null ? c.empty : pct < 100 ? c.fix(c.total - c.passed) : null };
  });
}

export const STATUS_LABEL = { compliant: 'Compliant', partial: 'Partially compliant', non_compliant: 'Non-compliant', not_assessed: 'Not assessed' };
export const STATUS_TONE = { compliant: 'ok', partial: 'warning', non_compliant: 'critical', not_assessed: 'neutral' };

// Weighted across assessed controls only. A control with no records never raises or lowers the score.
export function summarize(controls) {
  const assessed = controls.filter((c) => c.pct !== null);
  const weight = assessed.reduce((s, c) => s + c.weight, 0);
  const score = weight ? Math.round(assessed.reduce((s, c) => s + c.pct * c.weight, 0) / weight) : null;
  const status = score === null ? 'not_assessed' : score >= 90 ? 'compliant' : score >= 70 ? 'partial' : 'non_compliant';
  const gaps = assessed.filter((c) => c.pct < 100).sort((a, b) => b.weight * (100 - b.pct) - a.weight * (100 - a.pct));
  return { score, status, assessed: assessed.length, gaps, unassessed: controls.filter((c) => c.pct === null) };
}

export const reportRows = (controls) => controls.map((c) => ({
  control: c.label, standard: c.standard, status: STATUS_LABEL[c.status],
  met: c.passed, total: c.total, percent: c.pct === null ? '' : c.pct, recommendation: c.recommendation || '',
}));

export function reportHtml(controls, summary) {
  const line = (c) => `<tr><td>${c.label}<br><small>${c.standard}</small></td><td>${STATUS_LABEL[c.status]}</td><td>${c.pct === null ? 'No records' : `${c.passed} of ${c.total} (${c.pct}%)`}</td></tr>`;
  const recs = [...summary.gaps, ...summary.unassessed].map((c) => `<li>${c.recommendation}</li>`).join('');
  return `<p>Generated ${isoDate()}. Overall status: <b>${STATUS_LABEL[summary.status]}</b>. Score: <b>${summary.score === null ? 'not available' : `${summary.score}%`}</b>, based on ${summary.assessed} of ${controls.length} controls with records.</p>
<h2>Controls</h2><table border="1" cellpadding="6" style="border-collapse:collapse;font-size:12px;width:100%"><tr><th align="left">Control</th><th align="left">Status</th><th align="left">Adherence</th></tr>${controls.map(line).join('')}</table>
<h2>Recommendations</h2>${recs ? `<ol>${recs}</ol>` : '<p>No open recommendations.</p>'}
<p><small>This report reflects the records held in this workspace. It is not a legal determination of compliance.</small></p>`;
}