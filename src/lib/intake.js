const STOP = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'for', 'with', 'on', 'is', 'are', 'do', 'does', 'you', 'your', 'how', 'what', 'describe', 'provide', 'including', 'any', 'all', 'that', 'it', 'as', 'be', 'by', 'from', 'at', 'we', 'our']);

export function tokens(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOP.has(t));
}

const KEYWORDS = [
  ['human_oversight', ['oversight', 'clinician', 'override', 'review', 'automation', 'bias', 'label', 'approval', 'human']],
  ['incident_response', ['incident', 'breach', 'notification', 'forensic', 'tabletop', 'remediation', 'escalation']],
  ['security', ['encryption', 'access', 'mfa', 'sso', 'logging', 'penetration', 'vulnerability', 'tenant', 'continuity', 'key', 'credential']],
  ['model_lifecycle', ['model', 'prompt', 'training', 'fine-tune', 'evaluation', 'version', 'rollback', 'drift', 'fairness', 'foundation']],
  ['data_governance', ['phi', 'data', 'retention', 'deletion', 'subprocessor', 'residency', 'de-identification', 'classification', 'amendment']],
];

export function categorize(text = '') {
  const t = String(text).toLowerCase();
  let best = 'data_governance';
  let bestScore = 0;
  for (const [category, words] of KEYWORDS) {
    const score = words.reduce((sum, w) => (t.includes(w) ? sum + 1 : sum), 0);
    if (score > bestScore) {
      best = category;
      bestScore = score;
    }
  }
  return best;
}

export function scoreMatch(question, answer) {
  const q = new Set(tokens(question));
  if (!q.size) return 0;
  const hay = new Set(tokens(`${answer.question} ${answer.answer_text}`));
  let hits = 0;
  q.forEach((t) => {
    if (hay.has(t)) hits += 1;
  });
  return hits / q.size;
}

export function matchLibrary(question, answers) {
  let best = null;
  let bestScore = 0;
  for (const answer of answers) {
    const score = scoreMatch(question, answer);
    if (score > bestScore) {
      best = answer;
      bestScore = score;
    }
  }
  if (!best) return { answer: null, confidence: 0 };
  return { answer: best, confidence: Math.min(0.94, Math.max(0.32, Number((bestScore * 1.15).toFixed(2)))) };
}

function splitLine(line, delimiter) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else quoted = !quoted;
    } else if (ch === delimiter && !quoted) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

// Accepts pasted rows or an uploaded CSV/TSV. XLSX is converted by the intake desk;
// this parser covers the delimited export used for re-import and verification.
export function parseRows(raw) {
  const lines = String(raw).split(/\r?\n/).filter((l) => l.trim().length);
  if (!lines.length) return [];
  const delimiter = lines[0].includes('\t') ? '\t' : lines[0].split(',').length > 1 ? ',' : '\t';
  const header = splitLine(lines[0], delimiter).map((h) => h.toLowerCase());
  const qIdx = header.findIndex((h) => h.includes('question'));
  const hasHeader = qIdx !== -1;
  const sectionIdx = header.findIndex((h) => h.includes('section') || h.includes('domain') || h.includes('category'));
  const numberIdx = header.findIndex((h) => h.includes('no') || h === '#' || h.includes('id'));

  const rows = hasHeader ? lines.slice(1) : lines;
  return rows
    .map((line, i) => {
      const cells = splitLine(line, delimiter);
      const text = hasHeader ? cells[qIdx] : cells[cells.length > 1 ? 1 : 0];
      if (!text || text.length < 8) return null;
      return {
        number: hasHeader && numberIdx !== -1 ? cells[numberIdx] || String(i + 1) : String(i + 1),
        section: hasHeader && sectionIdx !== -1 ? cells[sectionIdx] : 'Imported sheet',
        question_text: text,
      };
    })
    .filter(Boolean);
}