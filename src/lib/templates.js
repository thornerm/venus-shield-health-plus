import { REQUIREMENTS } from '@/lib/packs';

export const EVIDENCE_TYPES = ['policy', 'attestation', 'config_export', 'screenshot', 'report', 'baa', 'risk_register'];

export const ASSESSMENT_TYPES = [
  { value: 'new_vendor', label: 'New vendor assessment' },
  { value: 'annual_refresh', label: 'Annual refresh' },
  { value: 'hospital_review', label: 'Hospital review response' },
  { value: 'phi_workflow', label: 'PHI workflow change' },
  { value: 'other', label: 'Other' },
];

export const ASSESSMENT_LABEL = Object.fromEntries(ASSESSMENT_TYPES.map((t) => [t.value, t.label]));

export const emptyTemplateItem = () => ({ title: '', type: 'report', requirement_key: '', source_system: '' });

// Frameworks a template touches, derived from the requirements its items cover.
export function templateFrameworks(template) {
  const keys = new Set((template?.items || []).flatMap((item) => item.requirement_refs || []));
  return [...new Set(REQUIREMENTS.filter((r) => keys.has(r.key)).map((r) => r.framework))];
}