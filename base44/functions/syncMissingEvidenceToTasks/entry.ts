import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const MAX_ITEMS = 50;
const TASKS_URL = 'https://tasks.googleapis.com/tasks/v1/users/@me/lists/@default/tasks';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const incoming = Array.isArray(body.items) ? body.items : [];
    const items = incoming
      .filter((item) => item && typeof item.title === 'string' && item.title.trim())
      .slice(0, MAX_ITEMS)
      .map((item) => ({
        title: item.title.trim().slice(0, 250),
        notes: typeof item.notes === 'string' ? item.notes.slice(0, 1500) : '',
      }));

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