import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Criteria come from the active questionnaire's required_requirements plus the
// attributes a reviewer needs before an item can enter an evidence pack.
function evaluateEvidence(item, questionnaire, vendor) {
  const missing = [];

  const required = (questionnaire?.required_requirements || []).filter(Boolean);
  const covered = new Set((item.requirement_refs || []).filter(Boolean));

  for (const code of required) {
    if (!covered.has(code)) missing.push(`Requirement ${code} is not covered`);
  }
  if (!required.length && !covered.size) {
    missing.push('No requirement references recorded');
  }

  if (!item.file_url) missing.push('Supporting file is not attached');
  if (!item.source_system) missing.push('Source system is not named');
  if (!item.last_reviewed_date) missing.push('Last reviewed date is missing');

  if (!item.valid_until) {
    missing.push('Validity end date is missing');
  } else {
    const until = new Date(`${String(item.valid_until).slice(0, 10)}T00:00:00Z`);
    const now = new Date();
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    if (!Number.isNaN(until.getTime()) && until < today) {
      missing.push('Evidence expired before it was submitted');
    }
  }

  if (!vendor || !vendor.contact_email) {
    missing.push('Submitting vendor has no contact email on file');
  }

  return { missing, complete: missing.length === 0 };
}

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

    const inProgress = await base44.asServiceRole.entities.Questionnaire.filter(
      { status: 'in_progress' },
      { limit: 1 }
    );
    let questionnaire = inProgress.items[0] || null;
    if (!questionnaire) {
      const intake = await base44.asServiceRole.entities.Questionnaire.filter({ status: 'intake' }, { limit: 1 });
      questionnaire = intake.items[0] || null;
    }
    if (!questionnaire) {
      const first = await base44.asServiceRole.entities.Questionnaire.list({ limit: 1 });
      questionnaire = first.items[0] || null;
    }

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

    const { missing, complete } = evaluateEvidence(item, questionnaire, vendor);

    if (!complete) {
      await base44.asServiceRole.entities.EvidenceItem.update(item.id, {
        review_status: 'incomplete',
        missing_requirements: missing,
      });
    }

    return Response.json({
      complete,
      missing,
      evidence_item_id: item.id,
      title: item.title,
      vendor_name: vendor?.name || item.vendor_name || '',
      questionnaire_title: questionnaire?.title || '',
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}