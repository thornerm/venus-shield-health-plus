import { daysUntil } from '@/lib/format';
import { REQUIREMENTS } from '@/lib/packs';

const MIN_DIGITS = 4;
const MIN_TEXT = 6;

const GENERIC = new Set([
  'hipaa', 'security', 'privacy', 'rule', 'health', 'insurance', 'portability', 'accountability',
  'federal', 'regulation', 'regulations', 'requirement', 'requirements', 'data', 'breach',
  'notification', 'standard', 'standards', 'protected', 'information', 'code', 'section',
  'title', 'part', 'subpart', 'chapter', 'article', 'civil', 'business', 'commerce', 'service',
  'services', 'department', 'center', 'program', 'office', 'national', 'institute', 'guidance',
]);

export const COVERAGE_LABEL = { covered: 'Covered', missing: 'Missing', outdated: 'Outdated', unverified: 'Unverified' };
export const COVERAGE_TONE = { covered: 'ok', missing: 'critical', outdated: 'critical', unverified: 'warning' };
export const COVERAGE_ORDER = { missing: 0, outdated: 1, unverified: 2, covered: 3 };

const normalize = (value) => String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const digitKey = (value) => (String(value ?? '').match(/\d+/g) || []).join('');
const words = (value) => String(value ?? '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const distinctiveWords = (value) =>
  words(value).filter((w) => w.length >= 4 && !GENERIC_WORDS.has(w) && !/^\d+$/.test(w));

const digitOverlap = (a, b) => {
  const left = digitKey(a);
  const right = digitKey(b);
  if (left.length < 4 || right.length < 4) return false;
  return left.includes(right) || right.includes(left);
};

const textOverlap = (a, b) => {
  const left = normalize(a);
  const right = normalize(b);
  if (left.length < 6 || right.length < 6) return false;
  return left.includes(right) || right.includes(left);
};

const latest = (dates) => dates.filter(Boolean).sort().slice(-1)[0] || null;

// An evidence item is current only when it is inside its validity window and has been verified.
export function evidenceState(item) {
  if (!item) return 'missing';
  if (item.status === 'expired' || item.status === 'missing') return 'outdated';
  if (item.valid_until) {
    const left = daysUntil(item.valid_until);
    if (left !== null && left < 0) return 'outdated';
  }
  return item.review_status === 'verified' ? 'current' : 'unverified';
}

function resolveCoverage(items, forceMissing = false) {
  const states = items.map(evidenceState);
  const issues = new Set();
  if (states.includes('outdated')) issues.add('outdated');
  if (states.includes('unverified')) issues.add('unverified');
  if (states.length === 0) return { status: 'missing', issues: [...issues] };
  if (states.includes('current')) return { status: 'covered', issues: [...issues] };
  return { status: states.includes('outdated') ? 'outdated' : 'unverified', issues: [...issues] };
}

const POLICY_CODE_RE = /\b[A-Z]{1,3}-\d{1,3}\b/g;

function artifactPolicyCodes(artifact) {
  return [...String(artifact || '').matchAll(POLICY_CODE_RE)].map((m) => m[0]);
}

function catalogPolicyCodes(requirement) {
  const haystack = `${requirement.regulation} ${requirement.citation}`;
  return REQUIREMENTS.filter(
    (entry) =>
      textOverlap(requirement.citation, entry.key) ||
      digitOverlap(requirement.citation, entry.key) ||
      identifierOverlap(entry.key, haystack)
  ).flatMap((entry) => entry.policyCodes);
}

// Identifier overlap catches refs like "AB3030" or "CO-SB26-189" against a row named "California AB 3030".
const identifierOverlap = (value, haystack) => {
  const needle = normalize(value);
  const text = normalize(haystack);
  if (needle.length < 4 || text.length < 4) return false;
  return text.includes(needle) || needle.includes(text);
};

// Evidence refs often abbreviate the state ("TX-HB149"); expand the common prefixes so they meet the spelled-out row.
const STATE_ALIASES = {
  tx: 'texas', ca: 'california', co: 'colorado', ny: 'newyork', wa: 'washington', il: 'illinois',
  fl: 'florida', ma: 'massachusetts', nj: 'newjersey', pa: 'pennsylvania', oh: 'ohio', ga: 'georgia',
  nc: 'northcarolina', va: 'virginia', az: 'arizona', or: 'oregon', mn: 'minnesota', md: 'maryland',
};

const expandedRef = (ref) => {
  const parts = words(ref);
  if (parts.length < 2 || !STATE_ALIASES[parts[0]]) return null;
  return normalize(STATE_ALIASES[parts[0]] + parts.slice(1).join(''));
};

function refMatchesRequirement(ref, requirement) {
  if (!ref) return false;
  const haystack = `${requirement.regulation} ${requirement.citation}`;
  if (textOverlap(ref, requirement.citation)) return true;
  if (digitOverlap(ref, requirement.citation)) return true;
  if (identifierOverlap(ref, haystack)) return true;
  const expanded = expandedRef(ref);
  if (expanded && normalize(haystack).includes(expanded)) return true;
  const norm = normalize(ref);
  return distinctiveWords(haystack).some((w) => norm.includes(w));
}

function linkPolicies(linkedEvidence, policies, bindings) {
  const ids = new Set(linkedEvidence.map((e) => e.policy_id).filter(Boolean));
  const linkedPolicies = policies.filter((p) => ids.has(p.id));
  const agentNames = new Set(linkedEvidence.map((e) => e.agent_name).filter(Boolean));
  bindings
    .filter((b) => b.status === 'bound' && ids.has(b.policy_id) && b.agent_name)
    .forEach((b) => agentNames.add(b.agent_name));
  return { linkedPolicies, agentNames: [...agentNames] };
}

export function buildRegulationCoverage({ requirements = [], evidence = [], policies = [], bindings = [] }) {
  return requirements
    .map((requirement) => {
      const codes = new Set([...artifactPolicyCodes(requirement.module_artifact), ...catalogPolicyCodes(requirement)]);
      const codePolicies = policies.filter((p) => codes.has(p.code));
      const codeIds = new Set(codePolicies.map((p) => p.id));

      const linkedEvidence = evidence.filter(
        (item) =>
          (item.policy_id && codeIds.has(item.policy_id)) ||
          (item.requirement_refs || []).some((ref) => refMatchesRequirement(ref, requirement))
      );

      const { linkedPolicies: evidencePolicies, agentNames } = linkPolicies(linkedEvidence, policies, bindings);
      const linkedPolicies = [...codePolicies, ...evidencePolicies.filter((p) => !codeIds.has(p.id))];
      const { status, issues } = resolve(linkedEvidence);

      return {
        id: requirement.id,
        kind: 'regulatory',
        title: requirement.regulation,
        reference: requirement.citation,
        context: [requirement.jurisdiction, requirement.current_status].filter(Boolean).join(' · '),
        to: '/regulatory',
        evidence: linkedEvidence,
        policies: linkedPolicies,
        agents: agentNames,
        lastReviewed: latest([...linkedEvidence.map((e) => e.last_reviewed_date), ...linkedPolicies.map((p) => p.last_reviewed_date)]),
        status,
        issues,
      };
    })
    .sort((a, b) => COVERAGE_ORDER[a.status] - COVERAGE_ORDER[b.status] || a.title.localeCompare(b.title));
}

export function buildQuestionCoverage({ questions = [], questionnaires = [], evidence = [], policies = [], bindings = [] }) {
  const byId = new Map(evidence.map((e) => [e.id, e]));
  const titles = new Map(questionnaires.map((q) => [q.id, q.title]));

  return questions
    .map((question) => {
      const linked = new Map();
      (question.evidence_refs || []).forEach((ref) => {
        if (byId.has(ref)) {
          linked.set(ref, byId.get(ref));
          return;
        }
        const norm = normalize(ref);
        if (norm.length < 6) return;
        evidence.forEach((item) => {
          const key = normalize(item.title);
          if (key.length >= 6 && (key.includes(norm) || norm.includes(key))) linked.set(item.id, item);
        });
      });

      const linkedEvidence = [...linked.values()];
      const { linkedPolicies, agentNames } = linkPolicies(linkedEvidence, policies, bindings);
      const base = resolve(linkedEvidence);
      const awaitingApproval = question.review_state && question.review_state !== 'human_approved';
      const issues = new Set(base.issues);
      if (awaitingApproval && linkedEvidence.length) issues.add('unverified');

      return {
        id: question.id,
        kind: 'question',
        title: question.question_text || 'Untitled question',
        reference: [question.number, question.category?.replace(/_/g, ' ')].filter(Boolean).join(' · '),
        context: titles.get(question.questionnaire_id) || 'Unassigned questionnaire',
        to: question.questionnaire_id ? `/questionnaires/${question.questionnaire_id}` : '/questionnaires',
        evidence: linkedEvidence,
        policies: linkedPolicies,
        agents: agentNames,
        lastReviewed: latest(linkedEvidence.map((e) => e.last_reviewed_date)),
        status: base.status === 'covered' && awaitingApproval ? 'unverified' : base.status,
        issues: [...issues],
      };
    })
    .sort((a, b) => COVERAGE_ORDER[a.status] - COVERAGE_ORDER[b.status] || a.title.localeCompare(b.title));
}

export function summarizeCoverage(rows = []) {
  const count = (status) => rows.filter((r) => r.status === status).length;
  const covered = count('covered');
  return {
    total: rows.length,
    covered,
    missing: count('missing'),
    outdated: count('outdated'),
    unverified: count('unverified'),
    coverage: rows.length ? Math.round((covered / rows.length) * 100) : 0,
  };
}