import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const CONNECTOR_ID = '6a23a8139f9ee5271da5cabd';
const API = 'https://sheets.googleapis.com/v4/spreadsheets';

const TABS = {
  deal: {
    tab: 'Deal intake',
    entity: 'DealIntake',
    header: ['ID', 'Client', 'Hospital', 'Plan', 'Deal value', 'Review deadline', 'Status', 'Critical', 'Last synced'],
    row: (r: any) => [r.id, r.client_name, r.hospital_name, r.plan, r.deal_value ?? 0, r.review_deadline || '', r.status, r.is_critical ? 'Yes' : 'No', new Date().toISOString()],
  },
  questionnaire: {
    tab: 'Questionnaires',
    entity: 'Questionnaire',
    header: ['ID', 'Title', 'Hospital', 'Due date', 'Status', 'Questions', 'Answered', 'Needs evidence', 'Deal value', 'Last synced'],
    row: (r: any) => [r.id, r.title, r.hospital_name, r.due_date || '', r.status, r.question_count ?? 0, r.answered_count ?? 0, r.needs_evidence_count ?? 0, r.deal_value ?? 0, new Date().toISOString()],
  },
};

async function gs(token: string, url: string, init: any = {}) {
  const res = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `Google Sheets error ${res.status}`);
  return data;
}

async function ensureTab(token: string, sheetId: string, cfg: any) {
  const meta = await gs(token, `${API}/${sheetId}?fields=sheets.properties.title`);
  const exists = (meta.sheets || []).some((s: any) => s.properties.title === cfg.tab);
  if (exists) return;
  await gs(token, `${API}/${sheetId}:batchUpdate`, {
    method: 'POST',
    body: JSON.stringify({ requests: [{ addSheet: { properties: { title: cfg.tab } } }] }),
  });
  await gs(token, `${API}/${sheetId}/values/${encodeURIComponent(`'${cfg.tab}'!A1`)}?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    body: JSON.stringify({ values: [cfg.header] }),
  });
}

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { action, spreadsheetId, kind, id } = await req.json().catch(() => ({}));
    if (!['check', 'push', 'sync_all'].includes(action)) return Response.json({ error: 'Invalid action' }, { status: 400 });

    let token: string;
    try {
      ({ accessToken: token } = await base44.asServiceRole.connectors.getCurrentAppUserConnection(CONNECTOR_ID));
    } catch (_e) {
      return Response.json({ error: 'not_connected' }, { status: 409 });
    }
    if (!token) return Response.json({ error: 'not_connected' }, { status: 409 });

    if (action === 'check' && !spreadsheetId) return Response.json({ connected: true });
    if (!spreadsheetId || typeof spreadsheetId !== 'string' || !/^[\w-]{20,}$/.test(spreadsheetId)) {
      return Response.json({ error: 'A valid spreadsheet ID is required' }, { status: 400 });
    }

    if (action === 'check') {
      const meta = await gs(token, `${API}/${spreadsheetId}?fields=properties.title`);
      return Response.json({ connected: true, title: meta.properties?.title });
    }

    if (action === 'push') {
      const cfg = (TABS as any)[kind];
      if (!cfg || !id) return Response.json({ error: 'kind and id are required' }, { status: 400 });
      const record = await base44.entities[cfg.entity].get(id).catch((e: any) => (e.status === 404 ? null : Promise.reject(e)));
      if (!record) return Response.json({ error: 'Not found' }, { status: 404 });
      await ensureTab(token, spreadsheetId, cfg);
      const col = await gs(token, `${API}/${spreadsheetId}/values/${encodeURIComponent(`'${cfg.tab}'!A:A`)}`);
      const ids = (col.values || []).map((v: string[]) => v[0]);
      const idx = ids.indexOf(record.id);
      const values = [cfg.row(record)];
      if (idx >= 0) {
        await gs(token, `${API}/${spreadsheetId}/values/${encodeURIComponent(`'${cfg.tab}'!A${idx + 1}`)}?valueInputOption=USER_ENTERED`, {
          method: 'PUT', body: JSON.stringify({ values }),
        });
      } else {
        await gs(token, `${API}/${spreadsheetId}/values/${encodeURIComponent(`'${cfg.tab}'!A1`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`, {
          method: 'POST', body: JSON.stringify({ values }),
        });
      }
      return Response.json({ ok: true });
    }

    // sync_all: rewrite both tabs from the app's current records
    const counts: Record<string, number> = {};
    for (const cfg of Object.values(TABS) as any[]) {
      const res = await base44.entities[cfg.entity].list('-created_date', 500);
      const items = Array.isArray(res) ? res : res.items || [];
      await ensureTab(token, spreadsheetId, cfg);
      await gs(token, `${API}/${spreadsheetId}/values/${encodeURIComponent(`'${cfg.tab}'!A2:Z`)}:clear`, { method: 'POST', body: '{}' });
      if (items.length) {
        await gs(token, `${API}/${spreadsheetId}/values/${encodeURIComponent(`'${cfg.tab}'!A2`)}?valueInputOption=USER_ENTERED`, {
          method: 'PUT', body: JSON.stringify({ values: items.map(cfg.row) }),
        });
      }
      counts[cfg.tab] = items.length;
    }
    return Response.json({ ok: true, counts });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}