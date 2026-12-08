import { REQUIREMENTS } from '@/lib/packs';

const normalize = (value) => String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

// A file fulfils a requirement when its refs name it, or when it evidences a policy that serves it.
export function scoreEvidenceItems({ evidence = [], policies = [] }) {
  const codeById = new Map(policies.map((p) => [p.id, p.code]));
  const total = REQUIREMENTS.length;
  const scores = new Map();

  evidence.forEach((item) => {
    const refs = (item.requirement_refs || []).map(normalize).filter((ref) => ref.length >= 4);
    const code = codeById.get(item.policy_id);

    const keys = REQUIREMENTS.filter((req) => {
      if (code && req.policyCodes.includes(code)) return true;
      const key = normalize(req.key);
      return refs.some((ref) => ref === key || (ref.length >= 6 && (ref.includes(key) || key.includes(ref))));
    }).map((req) => req.key);

    scores.set(item.id, {
      met: keys.length,
      total,
      percent: total ? Math.round((keys.length / total) * 100) : 0,
      keys,
    });
  });

  return scores;
}