import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const iso = (d) => d.toISOString().slice(0, 10);
const LABELS = { needs_refresh: 'Needs refresh', rejected: 'Rejected' };

// Record fields reach the vendor email as HTML, so every interpolated value is escaped.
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

    const { evidence_item_id } = await req.json().catch(() => ({}));
    if (!evidence_item_id) return Response.json({ error: 'evidence_item_id is required' }, { status: 400 });

    const item = await base44.asServiceRole.entities.EvidenceItem.get(evidence_item_id).catch((e) =>
      e.status === 404 ? null : Promise.reject(e)
    );
    if (!item) return Response.json({ error: 'Evidence item not found' }, { status: 404 });

    const label = LABELS[item.review_status];
    if (!label) return Response.json({ skipped: true, reason: 'status_not_applicable' });

    const vendorById = item.vendor_id
      ? await base44.asServiceRole.entities.Vendor.get(item.vendor_id).catch((e) =>
          e.status === 404 ? null : Promise.reject(e)
        )
      : null;
    const vendorByName =
      !vendorById && item.vendor_name
        ? (await base44.asServiceRole.entities.Vendor.filter({ name: item.vendor_name }, { limit: 1 })).items[0] || null
        : null;
    const vendor = vendorById || vendorByName;
    const to = vendor?.contact_email || '';
    const vendorLabel = vendor?.contact_name || vendor?.name || item.vendor_name || 'there';

    const missing = item.missing_requirements || [];
    const details =
      [item.review_note, missing.length ? `Outstanding: ${missing.join('; ')}` : '', item.notes]
        .filter(Boolean)
        .join(' | ') || 'No additional notes were recorded.';

    let delivery = 'not_sent';
    let deliveryNote = '';
    if (!to) {
      deliveryNote = 'No contact email on file for this vendor.';
    } else {
      try {
        const res = await base44.asServiceRole.integrations.Core.SendEmail({
          to,
          template_name: 'EvidenceStatusUpdate',
          variables: {
            vendor_name: esc(vendorLabel),
            evidence_title: esc(item.title),
            status_label: esc(label),
            agent_name: esc(item.agent_name || 'Not linked'),
            valid_until: esc(item.valid_until || 'Not specified'),
            details: esc(details),
          },
          category: 'transactional',
        });
        if (res && res.success === false) {
          delivery = 'refused';
          deliveryNote = res.message || res.reason || 'The email service refused this recipient.';
        } else {
          delivery = 'sent';
        }
      } catch (error) {
        delivery = 'failed';
        deliveryNote = error.message;
      }
    }

    await base44.asServiceRole.entities.Notification.create({
      title: `${label}: ${item.title}`,
      message: `${vendor?.name || item.vendor_name || 'Vendor'} was sent a "${label}" summary. Delivery: ${delivery}${deliveryNote ? ` — ${deliveryNote}` : ''}.`,
      category: 'vendor_reminder',
      severity: item.review_status === 'rejected' ? 'critical' : 'warning',
      recipient_name: vendorLabel === 'there' ? 'Vendor contact' : vendorLabel,
      recipient_email: to,
      recipient_role: 'vendor',
      agent_id: item.agent_id || '',
      agent_name: item.agent_name || '',
      evidence_item_id: item.id,
      status: 'read',
      acknowledged_date: iso(new Date()),
    });

    return Response.json({ skipped: false, delivery, delivery_note: deliveryNote, to, status: label });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}