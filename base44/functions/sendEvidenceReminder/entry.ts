import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const iso = (d) => d.toISOString().slice(0, 10);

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

    // Re-check before reminding: the vendor may have completed it during the wait.
    const evaluated = await base44.functions.invoke('evaluateEvidenceItem', { evidence_item_id: item.id });
    const result = evaluated?.data || {};
    if (result.complete) {
      const forwarded = await base44.functions.invoke('notifyEvidenceVerification', { evidence_item_id: item.id });
      return Response.json({ skipped: true, reason: 'completed_during_wait', forwarded: forwarded?.data || null });
    }
    const missing = result.missing || [];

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
    let delivery = 'not_sent';
    let deliveryNote = '';

    if (!to) {
      deliveryNote = 'No contact email on file for this vendor.';
    } else {
      try {
        const res = await base44.asServiceRole.integrations.Core.SendEmail({
          to,
          template_name: 'EvidenceReminder',
          variables: {
            vendor_name: esc(vendor?.contact_name || vendor?.name || item.vendor_name || 'there'),
            evidence_title: esc(item.title),
            questionnaire_title: esc(result.questionnaire_title || 'the hospital questionnaire'),
            missing_items: esc(missing.join(' · ')),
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

    await base44.asServiceRole.entities.EvidenceItem.update(item.id, {
      review_status: 'reminder_sent',
      reminder_sent_date: iso(new Date()),
      missing_requirements: missing,
    });

    await base44.asServiceRole.entities.Notification.create({
      title: `Vendor reminder: ${item.title}`,
      message: `${vendor?.name || item.vendor_name || 'Vendor'} was reminded about ${missing.length} outstanding item(s): ${missing.join('; ')}. Delivery: ${delivery}${deliveryNote ? ` — ${deliveryNote}` : ''}.`,
      category: 'vendor_reminder',
      severity: 'warning',
      recipient_name: vendor?.contact_name || vendor?.name || item.vendor_name || 'Vendor contact',
      recipient_email: to,
      recipient_role: 'vendor',
      agent_id: item.agent_id || '',
      agent_name: item.agent_name || '',
      evidence_item_id: item.id,
      status: 'read',
      acknowledged_date: iso(new Date()),
    });

    return Response.json({ skipped: false, delivery, delivery_note: deliveryNote, to, missing });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}