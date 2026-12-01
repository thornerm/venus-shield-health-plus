import { isoDate } from '@/lib/format';

export const TEMPLATE_KEYS = [
  'ai_acceptable_use',
  'vendor_subprocessor_management',
  'human_oversight',
  'ai_incident_response',
  'model_change_management',
  'phi_in_prompt',
  'ab_3030',
  'colorado_ai',
  'texas_traiga',
  'onc_hti_1',
];

const TEMPLATE_LABEL = {
  ai_acceptable_use: 'acceptable use',
  vendor_subprocessor_management: 'vendor subprocessor management',
  human_oversight: 'human oversight',
  ai_incident_response: 'ai incident response',
  model_change_management: 'model change management',
  phi_in_prompt: 'phi in prompt',
  ab_3030: 'ab 3030',
  colorado_ai: 'colorado ai',
  texas_traiga: 'texas traiga',
  onc_hti_1: 'onc hti 1',
};

const ALIASES = {
  title: ['title', 'policytitle', 'name', 'policyname'],
  code: ['code', 'policycode', 'ref', 'reference', 'policyref'],
  template_key: ['templatekey', 'template', 'templatename', 'policytemplate'],
  jurisdiction: ['jurisdiction', 'state', 'region'],
  is_addon: ['isaddon', 'addon', 'addonpolicy'],
  summary: ['summary', 'description', 'shortdescription'],
  body: ['body', 'content', 'text', 'policybody', 'policytext'],
  status: ['status', 'policystatus'],
  current_version: ['currentversion', 'version', 'ver'],
  owner_name: ['ownername', 'owner', 'policyowner'],
  approval_date: ['approvaldate', 'approved', 'approveddate'],
  delivered_at: ['deliveredat', 'delivered', 'deliverydate'],
  last_reviewed_date: ['lastrevieweddate', 'lastreviewed', 'revieweddate'],
  retention_until: ['retentionuntil', 'retention', 'retentiondate'],
  applies_to: ['appliesto', 'applies', 'scope'],
  source_note: ['sourcenote', 'source', 'notes', 'note'],
};

const HEADER_ORDER = ['code', 'title', 'template_key', 'jurisdiction', 'status', 'current_version', 'owner_name', 'is_addon', 'summary', 'body', 'applies_to', 'approval_date', 'delivered_at', 'last_reviewed_date', 'retention_until', 'source_note'];

const norm = (v) => String(v ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

function detectDelimiter(line) {
  const counts = { ',': 0, ';': 0, '\t': 0 };
  let quoted = false;
  for (const ch of line) {
    if (ch === '"') quoted = !quoted;
    else if (!quoted && counts[ch] !== undefined) counts[ch] += 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][1] ? Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0] : ',';
}

export function parseCsv(text) {
  const source = String(text || '').replace(/^\uFEFF/, '');
  const firstLine = source.split(/\r?\n/).find((l) => l.trim().length) || '';
  const delimiter = detectDelimiter(firstLine);
  const rows = [];
  let row = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (quoted) {
      if (ch === '"') {
        if (source[i + 1] === '"') { cur += '"'; i += 1; } else quoted = false;
      } else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (ch !== '\r') cur += ch;
  }
  if (cur.length || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((c) => String(c).trim().length));
}

function resolveTemplate(value) {
  const v = norm(value);
  if (!v) return '';
  const direct = TEMPLATE_KEYS.find((k) => norm(k) === v || norm(TEMPLATE_LABEL[k]) === v);
  if (direct) return direct;
  const loose = TEMPLATE_KEYS.find((k) => norm(TEMPLATE_LABEL[k]).includes(v) && v.length > 4);
  return loose || '';
}

function resolveJurisdiction(value) {
  const v = norm(value);
  if (!v) return '';
  if (['federal', 'us', 'usa', 'nationwide'].includes(v)) return 'federal';
  if (['ca', 'california'].includes(v)) return 'CA';
  if (['co', 'colorado'].includes(v)) return 'CO';
  if (['tx', 'texas'].includes(v)) return 'TX';
  if (['onc', 'onchti1', 'onc certification'].includes(v)) return 'ONC';
  if (['multi', 'multiple', 'federalandstate'].includes(v)) return 'multi';
  return '';
}

function resolveStatus(value) {
  const v = norm(value);
  if (!v) return 'draft';
  if (v === 'draft' || v === 'new') return 'draft';
  if (['inreview', 'review', 'pendingreview', 'underreview'].includes(v)) return 'in_review';
  if (v === 'approved') return 'approved';
  if (['delivered', 'published', 'deliveredtoowner'].includes(v)) return 'delivered';
  return '';
}

function resolveBool(value) {
  return ['true', 'yes', 'y', '1', 'addon', 'add'].includes(norm(value));
}

function resolveDate(value) {
  const v = String(value || '').trim();
  if (!v) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v);
  if (us) return `${us[3]}-${us[1].padStart(2, '0')}-${us[2].padStart(2, '0')}`;
  const parsed = Date.parse(v);
  if (Number.isFinite(parsed)) return new Date(parsed).toISOString().slice(0, 10);
  return '';
}

export function buildPolicyImport(csvText, existingPolicies = []) {
  const grid = parseCsv(csvText);
  if (grid.length < 2) return { rows: [], error: 'The file needs a header row and at least one policy row.' };

  const headers = grid[0].map(norm);
  const map = {};
  headers.forEach((h, i) => {
    Object.entries(ALIASES).forEach(([field, aliases]) => {
      if (map[field] === undefined && aliases.includes(h)) map[field] = i;
    });
  });
  if (map.code === undefined || map.title === undefined) {
    return { rows: [], error: 'The header must include at least a "code" column and a "title" column.' };
  }

  const existingByCode = new Map(existingPolicies.map((p) => [norm(p.code), p]));
  const seen = new Set();

  const rows = grid.slice(1).map((cells, index) => {
    const get = (field) => (map[field] === undefined ? '' : String(cells[map[field]] ?? '').trim());
    const issues = [];
    const warnings = [];

    const code = get('code');
    const title = get('title');
    if (!code) issues.push('Missing policy code');
    if (!title) issues.push('Missing title');

    const templateKey = resolveTemplate(get('template_key'));
    if (!templateKey) {
      issues.push(get('template_key') ? `Unknown template "${get('template_key')}"` : 'Missing template');
    }

    const status = resolveStatus(get('status'));
    if (!status) {
      warnings.push(`Unknown status "${get('status')}" — set to draft`);
    }

    const dates = {};
    ['approval_date', 'delivered_at', 'last_reviewed_date', 'retention_until'].forEach((field) => {
      const raw = get(field);
      const value = resolveDate(raw);
      if (raw && !value) warnings.push(`Unreadable date in ${field.replace(/_/g, ' ')}`);
      if (value) dates[field] = value;
    });

    const key = norm(code);
    if (key && seen.has(key)) issues.push('Duplicate code in this file');
    if (key) seen.add(key);
    const duplicateOf = existingByCode.get(key) || null;

    const payload = {
      code,
      title,
      template_key: templateKey,
      status: status || 'draft',
      is_addon: resolveBool(get('is_addon')),
      ...dates,
    };
    if (get('jurisdiction')) {
      const jurisdiction = resolveJurisdiction(get('jurisdiction'));
      if (jurisdiction) payload.jurisdiction = jurisdiction;
      else warnings.push(`Unknown jurisdiction "${get('jurisdiction')}"`);
    }
    if (get('current_version')) payload.current_version = get('current_version');
    ['summary', 'body', 'owner_name', 'applies_to', 'source_note'].forEach((field) => {
      if (get(field)) payload[field] = get(field);
    });

    return {
      index: index + 2,
      code: code || '—',
      title: title || '—',
      template_key: templateKey,
      status: payload.status,
      jurisdiction: payload.jurisdiction || '—',
      payload,
      duplicateOf,
      issues,
      warnings,
    };
  });

  return { rows, error: '' };
}

export function policyImportTemplate() {
  const example = {
    code: 'P-1',
    title: 'AI Acceptable Use Policy',
    template_key: 'ai_acceptable_use',
    jurisdiction: 'federal',
    status: 'approved',
    current_version: 'v1.2',
    owner_name: 'Dana Whitfield',
    is_addon: 'false',
    summary: 'One-line description of the policy.',
    body: 'Full policy text. Wrap long text in double quotes.',
    applies_to: 'Every registered agent',
    approval_date: isoDate(),
    delivered_at: isoDate(),
    last_reviewed_date: isoDate(),
    retention_until: '2032-10-27',
    source_note: 'Exported from the previous system',
  };
  const escape = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  return [
    HEADER_ORDER.join(','),
    HEADER_ORDER.map((h) => escape(example[h] ?? '')).join(','),
  ].join('\n');
}