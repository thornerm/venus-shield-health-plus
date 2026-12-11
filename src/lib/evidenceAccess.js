import { base44 } from '@/api/base44Client';

// Records the access in the audit trail first, then opens or downloads the file.
// If the log entry cannot be written, the file is not opened.
// The entry is written server-side: the accessor's name, email and role are taken from the
// signed-in session, never from this page.
export async function accessEvidenceFile(item, action, { source = 'workspace' } = {}) {
  await base44.functions.invoke('logEvidenceAccess', {
    evidence_item_id: item.id,
    action,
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