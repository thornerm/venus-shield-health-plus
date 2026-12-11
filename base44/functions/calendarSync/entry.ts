import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// App-user connector: every teammate connects their own Google Calendar.
const CONNECTOR_ID = '6b1842845bd854cf4d906c6b';
const CAL_BASE = 'https://www.googleapis.com/calendar/v3/calendars/primary';
const MAX_DEADLINES = 200;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function nextDay(date) {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
}

function eventBody(deadline) {
  return {
    summary: deadline.title,
    description: `${deadline.detail ? `${deadline.detail}\n\n` : ''}Venus Shield deadline, synced from the governance console.`,
    start: { date: deadline.date },
    end: { date: nextDay(deadline.date) },
    extendedProperties: { private: { venusShieldDeadline: '1', deadlineKey: deadline.key } },
  };
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    if (!CONNECTOR_ID) return Response.json({ connected: false, setup_pending: true });

    const body = await req.json().catch(() => ({}));
    const action = ['sync', 'push_task', 'sync_tasks'].includes(body.action) ? body.action : 'status';

    let accessToken;
    try {
      ({ accessToken } = await base44.asServiceRole.connectors.getCurrentAppUserConnection(CONNECTOR_ID));
    } catch {
      return Response.json({ connected: false });
    }
    if (!accessToken) return Response.json({ connected: false });

    const headers = { Authorization: `Bearer ${accessToken}` };
    const calendarRes = await fetch(CAL_BASE, { headers, signal: AbortSignal.timeout(10000) });
    if (!calendarRes.ok) return Response.json({ connected: false, error: 'calendar_unavailable' });
    const calendar = await calendarRes.json();
    const calendarInfo = {
      summary: calendar.summary || 'Primary calendar',
      timeZone: calendar.timeZone || null,
    };

    if (action === 'status') return Response.json({ connected: true, calendar: calendarInfo });

    let deadlines;

    if (action === 'push_task') {
      // A single assigned remediation task: the record is read here, never taken
      // from the caller, so the event always matches what was stored.
      const taskId = typeof body.task_id === 'string' ? body.task_id.trim() : '';
      if (!taskId) return Response.json({ connected: true, error: 'No task was named.' }, { status: 400 });

      const task = await base44.asServiceRole.entities.RenewalTask
        .get(taskId)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!task) return Response.json({ connected: true, error: 'That task could not be found.' }, { status: 404 });

      const ownsTask =
        user.role === 'admin' || task.created_by_id === user.id || task.assignee_email === user.email;
      if (!ownsTask) return Response.json({ connected: true, error: 'That task is not yours.' }, { status: 403 });

      if (task.status === 'done' || !task.due_date || !DAY.test(task.due_date)) {
        return Response.json({ connected: true, skipped: true });
      }

      const detail = task.agent_name
        ? `Threat remediation for ${task.agent_name}${task.policy_code ? ` · ${task.policy_code}` : ''}.`
        : String(task.description || 'Threat remediation task.');

      deadlines = [
        {
          key: `task-${task.id}`.slice(0, 200),
          title: String(task.title || 'Threat remediation task').slice(0, 240),
          date: task.due_date,
          detail: detail.slice(0, 900),
        },
      ];
    } else if (action === 'sync_tasks') {
      // Every open remediation task that belongs to the caller: assigned to them, raised by
      // them, or, for an admin, the whole queue. Records are read here, never taken from the
      // caller, and the task-<id> key means a repeat sync updates rather than duplicates.
      const found = await base44.asServiceRole.entities.RenewalTask.filter(
        { status: { $in: ['open', 'in_progress'] } },
        { sort: 'due_date', limit: 500 }
      );
      const email = String(user.email || '').toLowerCase();
      const mine = (Array.isArray(found) ? found : found.items || []).filter(
        (task) =>
          user.role === 'admin' ||
          task.created_by_id === user.id ||
          (task.assignee_email && String(task.assignee_email).toLowerCase() === email)
      );

      deadlines = mine
        .filter((task) => task.due_date && DAY.test(task.due_date))
        .slice(0, MAX_DEADLINES)
        .map((task) => ({
          key: `task-${task.id}`.slice(0, 200),
          title: String(task.title || 'Threat remediation task').slice(0, 240),
          date: task.due_date,
          detail: (task.agent_name
            ? `Threat remediation for ${task.agent_name}${task.policy_code ? ` · ${task.policy_code}` : ''}.`
            : String(task.description || 'Threat remediation task.')
          ).slice(0, 900),
        }));
    } else {
      const incoming = Array.isArray(body.deadlines) ? body.deadlines : [];
      deadlines = incoming
        .filter(
          (item) =>
            item &&
            typeof item.title === 'string' &&
            item.title.trim() &&
            typeof item.date === 'string' &&
            DAY.test(item.date)
        )
        .slice(0, MAX_DEADLINES)
        .map((item) => ({
          key: String(item.key || item.title).slice(0, 200),
          title: item.title.trim().slice(0, 240),
          date: item.date,
          detail: typeof item.detail === 'string' ? item.detail.slice(0, 900) : '',
        }));
    }

    if (!deadlines.length) {
      if (action === 'sync_tasks') {
        return Response.json({ connected: true, created: 0, updated: 0, unchanged: 0, failed: 0, total: 0 });
      }
      return Response.json({ connected: true, error: 'There are no dated deadlines to sync.' }, { status: 400 });
    }

    const now = Date.now();
    const listUrl =
      `${CAL_BASE}/events?maxResults=250&singleEvents=false&privateExtendedProperty=venusShieldDeadline%3D1` +
      `&timeMin=${encodeURIComponent(new Date(now - 365 * 86400000).toISOString())}` +
      `&timeMax=${encodeURIComponent(new Date(now + 730 * 86400000).toISOString())}`;
    const existingRes = await fetch(listUrl, { headers, signal: AbortSignal.timeout(15000) });
    if (!existingRes.ok) {
      return Response.json({ connected: true, error: 'Google Calendar refused the request. Reconnect and try again.' }, { status: 502 });
    }
    const existingData = await existingRes.json();
    const byKey = new Map();
    (existingData.items || []).forEach((event) => {
      const key = event?.extendedProperties?.private?.deadlineKey;
      if (key) byKey.set(key, event);
    });

    let created = 0;
    let updated = 0;
    let unchanged = 0;
    let failed = 0;

    for (let i = 0; i < deadlines.length; i += 5) {
      const chunk = deadlines.slice(i, i + 5);
      const results = await Promise.allSettled(
        chunk.map(async (deadline) => {
          const payload = eventBody(deadline);
          const existing = byKey.get(deadline.key);

          if (existing) {
            if (existing.summary === payload.summary && existing.start?.date === deadline.date) return 'unchanged';
            const res = await fetch(`${CAL_BASE}/events/${encodeURIComponent(existing.id)}`, {
              method: 'PATCH',
              headers: { ...headers, 'Content-Type': 'application/json' },
              body: JSON.stringify({
                summary: payload.summary,
                description: payload.description,
                start: payload.start,
                end: payload.end,
              }),
              signal: AbortSignal.timeout(15000),
            });
            if (!res.ok) throw new Error('update_failed');
            return 'updated';
          }

          const res = await fetch(`${CAL_BASE}/events`, {
            method: 'POST',
            headers: { ...headers, 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(15000),
          });
          if (!res.ok) throw new Error('create_failed');
          return 'created';
        })
      );

      results.forEach((result) => {
        if (result.status === 'rejected') {
          failed += 1;
        } else if (result.value === 'created') {
          created += 1;
        } else if (result.value === 'updated') {
          updated += 1;
        } else {
          unchanged += 1;
        }
      });
    }

    return Response.json({ connected: true, created, updated, unchanged, failed, total: deadlines.length, calendar: calendarInfo });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}