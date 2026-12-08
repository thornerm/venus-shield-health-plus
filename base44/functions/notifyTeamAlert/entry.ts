import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Record fields land in the alert email as HTML, so each interpolated value is escaped
// and the <br/> separators are composed outside the escaped text.
const esc = (value) =>
  String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const { kind, record_id } = await req.json().catch(() => ({}));
    if (!['critical_intake', 'vendor_evidence'].includes(kind) || !record_id) {
      return Response.json({ error: 'kind and record_id are required' }, { status: 400 });
    }

    const db = base44.asServiceRole.entities;
    let headline;
    let subheadline;
    let details;

    if (kind === 'critical_intake') {
      const d = await db.DealIntake.get(record_id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!d) return Response.json({ error: 'Deal intake not found' }, { status: 404 });
      headline = `Critical deal: ${esc(d.client_name)}`;
      subheadline = 'A deal intake was marked as critical.';
      details = [
        `Client: ${esc(d.client_name)}`,
        `Hospital: ${esc(d.hospital_name || 'not recorded')}`,
        `Review deadline: ${esc(d.review_deadline || 'not set')}`,
        `Deal value: ${esc(d.deal_value ? '$' + Number(d.deal_value).toLocaleString() : 'n/a')}`,
      ].join('<br/>');
    } else {
      const e = await db.EvidenceItem.get(record_id).catch((err) => (err.status === 404 ? null : Promise.reject(err)));
      if (!e) return Response.json({ error: 'Evidence item not found' }, { status: 404 });
      headline = `New vendor evidence: ${esc(e.title)}`;
      subheadline = `${esc(e.vendor_name || 'A vendor')} uploaded an evidence file.`;
      details = [
        `Vendor: ${esc(e.vendor_name || 'unknown')}`,
        `Type: ${esc((e.type || '').replace('_', ' '))}`,
        `Agent: ${esc(e.agent_name || 'not agent-specific')}`,
        `File attached: ${e.file_url ? 'yes' : 'no'}`,
      ].join('<br/>');
    }

    const admins = await db.User.filter({ role: 'admin' });
    const results = [];
    for (const a of admins) {
      if (!a.email) continue;
      const res = await base44.asServiceRole.integrations.Core.SendEmail({
        to: a.email,
        template_name: 'TeamAlert',
        variables: { headline, subheadline, details },
        category: 'transactional',
      });
      results.push({ to: a.email, ok: res?.success !== false });
    }
    return Response.json({ sent: results.filter((r) => r.ok).length, results });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}