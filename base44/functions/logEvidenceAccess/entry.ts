import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Writes the evidence-access audit entry server-side so the accessor identity comes from the
// signed-in session and never from the request body. Only the item id, the action and the
// originating surface are accepted from the caller.
const ACTIONS = ['view', 'download'];
const SOURCES = ['vendor_portal', 'evidence_packs', 'workspace'];

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const itemId = typeof body.evidence_item_id === 'string' ? body.evidence_item_id.trim() : '';
    const action = ACTIONS.includes(body.action) ? body.action : null;
    const source = SOURCES.includes(body.source) ? body.source : 'workspace';

    if (!itemId) return Response.json({ error: 'evidence_item_id is required' }, { status: 400 });
    if (!action) return Response.json({ error: 'action must be view or download' }, { status: 400 });

    const admin = base44.asServiceRole;
    const item = await admin.entities.EvidenceItem.get(itemId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!item) return Response.json({ error: 'Not found' }, { status: 404 });

    // The accessor's role is derived from the vendor records, not supplied by the caller.
    const accessorEmail = user.email || '';
    const vendorPage = await admin.entities.Vendor.list({ limit: 500 });
    const vendors = Array.isArray(vendorPage) ? vendorPage : (vendorPage && vendorPage.items) || [];
    const ownVendor = accessorEmail
      ? vendors.find((v) => (v.contact_email || '').toLowerCase() === accessorEmail.toLowerCase())
      : null;

    const log = await base44.entities.EvidenceAccessLog.create({
      evidence_item_id: item.id,
      evidence_title: item.title,
      evidence_type: item.type,
      file_ref: item.file_url,
      action,
      accessor_name: user.full_name || accessorEmail || 'Unknown',
      accessor_email: accessorEmail,
      accessor_role: ownVendor ? 'vendor' : 'reviewer',
      vendor_name: ownVendor ? ownVendor.name : item.vendor_name || '',
      source,
    });

    return Response.json({ ok: true, id: log.id });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}