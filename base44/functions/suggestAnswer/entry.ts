import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// This endpoint is open to anyone, so the paid drafting call is capped per visitor and per day.
const DAILY_PER_VISITOR = 20;
const DAILY_TOTAL = 200;

async function visitorHash(req) {
  const forwarded = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '';
  const ip = forwarded.split(',')[0].trim() || 'unknown';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip));
  return [...new Uint8Array(digest)]
    .slice(0, 8)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function readCounter(base44, key, window) {
  const found = await base44.asServiceRole.entities.UsageCounter.filter({ key, window }, { limit: 1 });
  const list = Array.isArray(found) ? found : (found && found.items) || [];
  return list[0] || null;
}

async function takeBudget(base44, window, visitor) {
  const counters = [
    { key: `suggestAnswer:visitor:${visitor}`, limit: DAILY_PER_VISITOR },
    { key: 'suggestAnswer:all', limit: DAILY_TOTAL },
  ];
  const existing = await Promise.all(counters.map((c) => readCounter(base44, c.key, window)));
  if (counters.some((c, i) => (existing[i] ? existing[i].count || 0 : 0) >= c.limit)) return false;
  const db = base44.asServiceRole.entities.UsageCounter;
  await Promise.all(
    counters.map((c, i) =>
      existing[i]
        ? db.update(existing[i].id, { count: (existing[i].count || 0) + 1 })
        : db.create({ key: c.key, window, count: 1 })
    )
  );
  return true;
}

// Bedrock-assisted answer drafting. Returns a suggestion only: the human review
// gate lives in the Module (a suggestion is never written to a QuestionItem).
export default async function (req) {
  try {
    const body = await req.json().catch(() => ({}));
    const question = typeof body.question === 'string' ? body.question.trim().slice(0, 900) : '';
    const category = typeof body.category === 'string' ? body.category.slice(0, 40) : 'data_governance';
    const hospital = typeof body.hospital === 'string' ? body.hospital.slice(0, 120) : '';
    const candidates = Array.isArray(body.candidates)
      ? body.candidates.filter((c) => typeof c === 'string').slice(0, 5).map((c) => c.slice(0, 700))
      : [];

    if (!question) return Response.json({ error: 'question is required' }, { status: 400 });

    const base44 = createClientFromRequest(req);

    const window = new Date().toISOString().slice(0, 10);
    const allowed = await takeBudget(base44, window, await visitorHash(req));
    if (!allowed) {
      return Response.json(
        { error: 'The daily AI drafting limit is used up. Library match and manual drafting still work.' },
        { status: 429 }
      );
    }

    const prompt = `You are drafting an answer for a US health-tech vendor responding to a hospital AI governance vendor questionnaire. The vendor runs AI agents against PHI-capable workflows. Shield is a read-only agent register and evidence engine: agent metadata only, no PHI, never in the production request path.

Question (category: ${category}): "${question}"
${hospital ? `Requesting hospital: ${hospital}` : ''}

Existing library answers that may be relevant (use only if actually relevant):
${candidates.length ? candidates.map((c, i) => `${i + 1}. ${c}`).join('\n') : 'None supplied.'}

Rules for the suggested answer:
- 60 to 110 words, first person plural, factual and specific. No marketing language.
- Only assert things supportable by a read-only agent register, policy pack, attestation records or evidence pack. Never claim runtime enforcement, inline gateways, kill switches or PHI inspection.
- Reference HIPAA where relevant (45 CFR 164.308(a)(1), 164.502(e), 164.504(e)).
- If the honest answer needs an artifact the vendor may not have, say what evidence must be attached instead of inventing it.
- State the limit of the claim where one exists.

Return JSON only.`;

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: 'object',
        properties: {
          suggestion: { type: 'string' },
          confidence: { type: 'number' },
          needs_evidence: { type: 'boolean' },
          evidence_note: { type: 'string' },
          rationale: { type: 'string' },
        },
        required: ['suggestion', 'confidence', 'needs_evidence', 'evidence_note', 'rationale'],
      },
    });

    return Response.json({
      suggestion: result.suggestion,
      confidence: result.confidence,
      needs_evidence: result.needs_evidence,
      evidence_note: result.evidence_note,
      rationale: result.rationale,
      review_required: true,
      model_route: 'Bedrock-hosted Claude under the Venus AWS BAA',
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}