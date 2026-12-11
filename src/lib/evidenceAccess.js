import { base44 } from '@/api/base44Client';

// Evidence file_url is user-writable (any vendor can set it), so a click may only ever open an
// address the platform issued: an app storage URI to sign, or a file on the app's own storage host.
// An arbitrary external https URL is refused instead of being navigated to.
const TRUSTED_FILE_HOSTS = ['base44.com'];

function trustedHttpsUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return '';
    const host = url.hostname.toLowerCase();
    const trusted = TRUSTED_FILE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
    return trusted ? url.toString() : '';
  } catch {
    return '';
  }
}

async function resolveEvidenceTarget(item) {
  const raw = typeof item?.file_url === 'string' ? item.file_url.trim() : '';
  if (!raw) throw new Error('This evidence item has no file attached.');
  if (/^https?:\/\//i.test(raw)) {
    const safe = trustedHttpsUrl(raw);
    if (!safe) throw new Error('This file is hosted outside the workspace, so it was not opened.');
    return safe;
  }
  const res = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: raw, expires_in: 300 });
  if (!res?.signed_url) throw new Error('The evidence file could not be opened.');
  return res.signed_url;
}

// Records the access in the audit trail first, then opens or downloads the file.
// If the log entry cannot be written, the file is not opened.
export async function accessEvidenceFile(item, action, { role = 'reviewer', source = 'workspace' } = {}) {
  const target = await resolveEvidenceTarget(item);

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

  const a = document.createElement('a');
  a.href = target;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  if (action === 'download') a.download = item.title || 'evidence';
  document.body.appendChild(a);
  a.click();
  a.remove();
}