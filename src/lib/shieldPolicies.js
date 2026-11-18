// Runtime policy helpers, matching the Venus Shield policy manager.
// The category is derived from the stored match criteria and decision; it is not a stored field.
export const POLICY_CATEGORIES = {
  sensitive: 'Sensitive information',
  financial: 'Financial actions',
  data: 'Data access',
  approval: 'Human approval',
  external: 'External integrations',
  custom: 'Custom rules',
};

export function policyCategory(policy) {
  const m = policy?.match || {};
  if (m.exfiltration === true) return 'sensitive';
  if (m.min_amount != null && m.min_amount !== '') return 'financial';
  if (policy?.required_decision === 'blocked') return 'data';
  if (policy?.required_decision === 'approval_required') return 'approval';
  if (Array.isArray(m.target_systems) && m.target_systems.length > 0) return 'external';
  return 'custom';
}

const toList = (v) => String(v || '').split(',').map((s) => s.trim()).filter(Boolean);

export const emptyPolicyForm = () => ({
  name: '', description: '', required_decision: 'allow', priority: 10,
  action_types: '', target_systems: '', min_amount: '', exfiltration: false,
});

export const policyToForm = (p) => ({
  name: p.name || '',
  description: p.description || '',
  required_decision: p.required_decision || 'allow',
  priority: p.priority ?? 10,
  action_types: (p.match?.action_types || []).join(', '),
  target_systems: (p.match?.target_systems || []).join(', '),
  min_amount: p.match?.min_amount ?? '',
  exfiltration: p.match?.exfiltration || false,
});

export function formToMatch(form) {
  const match = {};
  const actions = toList(form.action_types);
  const systems = toList(form.target_systems);
  if (actions.length) match.action_types = actions;
  if (systems.length) match.target_systems = systems;
  if (form.min_amount !== '' && form.min_amount !== null) match.min_amount = Number(form.min_amount);
  if (form.exfiltration) match.exfiltration = true;
  return match;
}