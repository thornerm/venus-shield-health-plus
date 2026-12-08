import { base44 } from '@/api/base44Client';
import { REQUIREMENTS } from '@/lib/packs';
import { listAll } from '@/lib/listAll';
import { daysUntil } from '@/lib/format';

const REVIEW_ISSUES = new Set(['rejected', 'incomplete', 'needs_refresh']);

export const STATUS_LABEL = {
  compliant: 'Compliant',
  partial: 'Partial',
  non_compliant: 'Non-compliant',
  not_assessed: 'Not assessed',
};

export const STATUS_TONE = {
  compliant: 'ok',
  partial: 'warning',
  non_compliant: 'critical',
  not_assessed: 'neutral',
};

// Expired, missing, rejected or past its validity date counts against the requirement.
function evidenceIssue(item) {
  if (item.status === 'expired' || item.status === 'missing') return true;
  if (REVIEW_ISSUES.has(item.review_status)) return true;
  if (item.valid_until) {
    const left = daysUntil(item.valid_until);
    if (left !== null && left < 0) return true;
  }
  return false;
}

const evidenceCurrent = (item) => !evidenceIssue(item) && item.review_status === 'verified';

async function loadBlockedActions() {
  const items = [];
  let cursor = null;
  for (;;) {
    const page = await base44.entities.ActionRecord.filter(
      { decision: 'blocked' },
      { sort: '-created_date', limit: 200, ...(cursor ? { cursor } : {}) }
    );
    items.push(...(page?.items || []));
    if (!page?.has_more || !page.next_cursor) return items;
    cursor = page.next_cursor;
  }
}

export async function loadRegulatoryCompliance() {
  const [policies, evidence, bindings, tasks, blocked] = await Promise.all([
    listAll(base44.entities.Policy, { sort: 'code' }),
    listAll(base44.entities.EvidenceItem, { sort: '-created_date' }),
    listAll(base44.entities.AgentPolicyBinding),
    listAll(base44.entities.RenewalTask, { sort: '-created_date' }),
    loadBlockedActions(),
  ]);
  return buildCompliance({ policies, evidence, bindings, tasks, blocked });
}

export function buildCompliance({ policies = [], evidence = [], bindings = [], tasks = [], blocked = [] }) {
  const matchedNames = (record) =>
    [record.policy_matched_name, ...(record.policy_matches || []).map((m) => m?.name)].filter(Boolean);
  const claimed = new Set();

  const rows = REQUIREMENTS.map((req) => {
    const codes = req.policyCodes;
    const linkedPolicies = policies.filter((p) => codes.includes(p.code));
    const policyIds = new Set(linkedPolicies.map((p) => p.id));
    const titles = new Set(linkedPolicies.map((p) => String(p.title || '').toLowerCase()).filter(Boolean));
    const linkedEvidence = evidence.filter(
      (e) => (e.requirement_refs || []).includes(req.key) || (e.policy_id && policyIds.has(e.policy_id))
    );
    const evidenceIds = new Set(linkedEvidence.map((e) => e.id));
    const linkedTasks = tasks.filter(
      (t) => codes.includes(t.policy_code) || policyIds.has(t.policy_id) || evidenceIds.has(t.evidence_item_id)
    );
    const linkedBindings = bindings.filter((b) => policyIds.has(b.policy_id));

    const violations = blocked.filter((record) => {
      const hit = matchedNames(record).some((name) => {
        const value = String(name).toLowerCase();
        return titles.has(value) || codes.some((code) => value.includes(code.toLowerCase()));
      });
      if (hit) claimed.add(record.id);
      return hit;
    });

    const nonCompliant = linkedEvidence.filter(evidenceIssue).length;
    const current = linkedEvidence.filter(evidenceCurrent).length;
    const actionsDone = linkedTasks.filter((t) => t.status === 'done').length;
    const actionsOpen = linkedTasks.length - actionsDone;
    const bound = linkedBindings.filter((b) => b.status === 'bound').length;
    const hasRecords = linkedPolicies.length || linkedEvidence.length || linkedTasks.length || violations.length;

    let status = 'not_assessed';
    if (hasRecords) {
      if (violations.length || nonCompliant) status = 'non_compliant';
      else if (current && (!linkedBindings.length || bound === linkedBindings.length)) status = 'compliant';
      else status = 'partial';
    }

    return {
      key: req.key,
      label: req.label,
      framework: req.framework,
      codes,
      status,
      violations: violations.length,
      latestViolation: violations[0]?.created_date || null,
      nonCompliant,
      current,
      evidenceCount: linkedEvidence.length,
      actionsDone,
      actionsOpen,
      policies: linkedPolicies.length,
      bound,
      bindings: linkedBindings.length,
    };
  });

  const unmappedViolations = blocked.filter((record) => !claimed.has(record.id)).length;
  const total = (pick) => rows.reduce((sum, row) => sum + pick(row), 0);

  return {
    rows,
    summary: {
      requirements: rows.length,
      compliant: rows.filter((r) => r.status === 'compliant').length,
      partial: rows.filter((r) => r.status === 'partial').length,
      nonCompliantRows: rows.filter((r) => r.status === 'non_compliant').length,
      notAssessed: rows.filter((r) => r.status === 'not_assessed').length,
      violations: total((r) => r.violations),
      unmappedViolations,
      nonCompliantItems: total((r) => r.nonCompliant),
      actionsDone: total((r) => r.actionsDone),
      actionsOpen: total((r) => r.actionsOpen),
    },
  };
}