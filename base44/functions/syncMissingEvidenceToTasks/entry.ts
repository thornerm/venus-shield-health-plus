import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const MAX_ITEMS = 50;
const TASKS_URL = 'https://tasks.googleapis.com/tasks/v1/users/@me/lists/@default/tasks';

function asRows(result) {
  return Array.isArray(result) ? result : (result && result.items) || [];
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    // The records read below bypass entity read rules (service role) and the write goes to the
    // app-level Google Tasks account, so only admins may trigger this sync.
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const incoming = Array.isArray(body.items) ? body.items.slice(0, MAX_ITEMS) : [];
    const idsOf = (kind) => [
      ...new Set(
        incoming
          .filter((item) => item && item.kind === kind && typeof item.id === 'string' && /^[a-f0-9]{24}$/i.test(item.id.trim()))
          .map((item) => item.id.trim())
      ),
    ];

    const regulatoryIds = idsOf('regulatory');
    const questionIds = idsOf('question');
    if (regulatoryIds.length === 0 && questionIds.length === 0) {
      return Response.json({ error: 'No missing evidence items to sync' }, { status: 400 });
    }

    // Task text is built from the stored records, never from caller-supplied wording.
    const admin = base44.asServiceRole;
    const [requirements, questions] = await Promise.all([
      regulatoryIds.length ? admin.entities.RegulatoryItem.filter({ id: { $in: regulatoryIds } }) : [],
      questionIds.length ? admin.entities.QuestionItem.filter({ id: { $in: questionIds } }) : [],
    ]);
    const requirementRows = asRows(requirements);
    const questionRows = asRows(questions);

    const questionnaireIds = [...new Set(questionRows.map((q) => q.questionnaire_id).filter(Boolean))];
    const questionnaires = questionnaireIds.length
      ? asRows(await admin.entities.Questionnaire.filter({ id: { $in: questionnaireIds } }))
      : [];
    const questionnaireTitles = new Map(questionnaires.map((q) => [q.id, q.title]));

    const items = [
      ...requirementRows.map((r) => ({
        title: `Evidence needed: ${r.regulation || 'Regulatory requirement'}`.slice(0, 250),
        notes: [
          r.citation,
          [r.jurisdiction, r.current_status].filter(Boolean).join(' · '),
          'Regulatory requirement',
          'Flagged as missing in Venus Shield evidence coverage.',
        ]
          .filter(Boolean)
          .join('\n')
          .slice(0, 1500),
      })),
      ...questionRows.map((q) => ({
        title: `Evidence needed: ${q.question_text || 'Questionnaire question'}`.slice(0, 250),
        notes: [
          [q.number, String(q.category || '').replace(/_/g, ' ')].filter(Boolean).join(' · '),
          questionnaireTitles.get(q.questionnaire_id) || 'Unassigned questionnaire',
          'Questionnaire question',
          'Flagged as missing in Venus Shield evidence coverage.',
        ]
          .filter(Boolean)
          .join('\n')
          .slice(0, 1500),
      })),
    ].slice(0, MAX_ITEMS);

    if (items.length === 0) {
      return Response.json({ error: 'No missing evidence items to sync' }, { status: 400 });
    }

    let accessToken;
    try {
      ({ accessToken } = await base44.asServiceRole.connectors.getConnection('googletasks'));
    } catch {
      return Response.json({ error: 'Google Tasks is not connected yet' }, { status: 400 });
    }
    if (!accessToken) {
      return Response.json({ error: 'Google Tasks is not connected yet' }, { status: 400 });
    }

    const headers = { Authorization: `Bearer ${accessToken}` };

    const existingRes = await fetch(`${TASKS_URL}?showCompleted=false&maxResults=100`, {
      headers,
      signal: AbortSignal.timeout(15000),
    });
    if (!existingRes.ok) {
      return Response.json(
        { error: 'Google Tasks rejected the request. Reconnect Google Tasks and try again.' },
        { status: 502 }
      );
    }
    const existing = await existingRes.json();
    const seen = new Set(
      (existing.items || []).map((task) => String(task.title || '').trim().toLowerCase()).filter(Boolean)
    );

    const results = await Promise.allSettled(
      items.map(async (item) => {
        if (seen.has(item.title.toLowerCase())) return { skipped: true, title: item.title };
        const created = await fetch(TASKS_URL, {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: item.title, notes: item.notes }),
          signal: AbortSignal.timeout(15000),
        });
        if (!created.ok) throw new Error(`Google Tasks refused "${item.title}"`);
        return { skipped: false, title: item.title };
      })
    );

    const created = results.filter((r) => r.status === 'fulfilled' && !r.value.skipped).length;
    const skipped = results.filter((r) => r.status === 'fulfilled' && r.value.skipped).length;
    const failed = results.filter((r) => r.status === 'rejected').length;

    return Response.json({ created, skipped, failed, total: items.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}