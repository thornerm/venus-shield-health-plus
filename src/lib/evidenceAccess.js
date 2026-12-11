import { base44 } from '@/api/base44Client';

// Records the access in the audit trail first, then opens or downloads the file.
// If the log entry cannot be written, the file is not opened.
export async function accessEvidenceFile(item, action, { role = 'reviewer', source = 'workspace' } = {}) {
  const user = await base44.auth.me();
  await base44.entities.EvidenceAccessLog.create({
    evidence_item_id: item.id,
    evidence_title: item.title,
    evidence_type: item.type,
    file_ref: item.file_url,
    action,
    accessor_name: user?.full_name || user?.email || 'Unknown',
    accessor_email: user?.email || '',
    accessor_role: role,
    vendor_name: item.vendor_name || '',
    source,
  });

  let url = item.file_url;
  if (!/^https?:\/\//.test(url)) {
    const res = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: url, expires_in: 300 });
    url = res.signed_url;
  }

  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  if (action === 'download') a.download = item.title || 'evidence';
  document.body.appendChild(a);
  a.click();
  a.remove();
}