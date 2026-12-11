import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// The token is the only credential on this public page, so only tokens from the app's
// cryptographic generator are accepted. A hand-picked or guessable token is refused here,
// not just in the share dialog.
const TOKEN_PATTERN = /^ts_[0-9a-f]{32}$/;

// Public, token-based trust page lookup. The share token is the credential, so the
// sign-in check is deliberately skipped; only the fields the public page renders are returned.
export default async function (req) {
  try {
    const { token } = await req.json().catch(() => ({}));
    if (typeof token !== 'string' || !token.trim()) {
      return Response.json({ error: 'token is required' }, { status: 400 });
    }
    const value = token.trim().toLowerCase().slice(0, 64);
    if (!TOKEN_PATTERN.test(value)) return Response.json({ share: null });

    const base44 = createClientFromRequest(req);
    const admin = base44.asServiceRole;

    const found = await admin.entities.TrustPageShare.filter({ token: value }, { limit: 1 });
    const share = Array.isArray(found) ? found[0] : (found && found.items ? found.items[0] : null);
    if (!share) return Response.json({ share: null });

    const today = new Date().toISOString().slice(0, 10);
    const live = share.status === 'active' && String(share.expires_date || '') >= today;

    if (live) {
      await admin.entities.AccessLogEntry.create({
        share_id: share.id,
        share_label: share.label,
        viewer_name: 'Trust page viewer',
        viewer_org: share.created_for || 'Hospital reviewer',
        viewer_domain: '—',
        action: 'view',
        resource: 'Trust page',
        ip_hint: 'logged at edge',
      });
      await admin.entities.TrustPageShare.update(share.id, {
        view_count: (share.view_count || 0) + 1,
        last_viewed_at: new Date().toISOString(),
      });
    }

    return Response.json({
      share: {
        id: share.id,
        label: share.label,
        scope: share.scope,
        expires_date: share.expires_date,
        status: share.status,
        view_count: share.view_count || 0,
        never_phi: share.never_phi !== false,
        created_for: share.created_for,
        created_date: share.created_date,
      },
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}