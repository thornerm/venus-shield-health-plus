import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const LINKEDIN_VERSION = '202601';
const MAX_CHARS = 3000;

function headers(accessToken, extra = {}) {
  return {
    Authorization: `Bearer ${accessToken}`,
    'X-Restli-Protocol-Version': '2.0.0',
    ...extra,
  };
}

async function administeredUrns(accessToken) {
  const res = await fetch(
    'https://api.linkedin.com/v2/organizationalEntityAcls?q=roleAssignee&role=ADMINISTRATOR&state=APPROVED&count=50',
    { headers: headers(accessToken), signal: AbortSignal.timeout(15000) }
  );
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    throw new Error(`LinkedIn returned ${res.status} while listing your pages. ${detail}`.trim());
  }
  const data = await res.json();
  const urns = (data.elements || [])
    .map((e) => e.organizationalTarget)
    .filter((u) => typeof u === 'string');
  return [...new Set(urns)];
}

async function publishPost(urn, text, accessToken) {
  const modern = await fetch('https://api.linkedin.com/rest/posts', {
    method: 'POST',
    headers: headers(accessToken, { 'Content-Type': 'application/json', 'LinkedIn-Version': LINKEDIN_VERSION }),
    body: JSON.stringify({
      author: urn,
      commentary: text,
      visibility: 'PUBLIC',
      distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
      lifecycleState: 'PUBLISHED',
      isReshareDisabledByAuthor: false,
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (modern.ok) return modern.headers.get('x-restli-id') || null;
  const modernError = (await modern.text()).slice(0, 400);

  const legacy = await fetch('https://api.linkedin.com/v2/ugcPosts', {
    method: 'POST',
    headers: headers(accessToken, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      author: urn,
      lifecycleState: 'PUBLISHED',
      specificContent: {
        'com.linkedin.ugc.ShareContent': { shareCommentary: { text }, shareMediaCategory: 'NONE' },
      },
      visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' },
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (legacy.ok) {
    const data = await legacy.json();
    return data.id || null;
  }
  const legacyError = (await legacy.text()).slice(0, 400);
  throw new Error(`LinkedIn refused the post. ${modernError} ${legacyError}`.trim());
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') {
      return Response.json({ error: 'Only workspace admins can publish to the company page.' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const action = body.action;

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('linkedin');
    if (!accessToken) return Response.json({ error: 'LinkedIn is not connected.' }, { status: 400 });

    if (action === 'pages') {
      const urns = await administeredUrns(accessToken);
      const results = await Promise.allSettled(
        urns.map(async (urn) => {
          const id = urn.split(':').pop();
          const res = await fetch(
            `https://api.linkedin.com/v2/organizations/${id}?projection=(id,localizedName)`,
            { headers: headers(accessToken), signal: AbortSignal.timeout(10000) }
          );
          const org = res.ok ? await res.json() : {};
          return { id: urn, name: org.localizedName || `Company page ${id}` };
        })
      );
      const pages = results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
      return Response.json({ pages });
    }

    if (action === 'post') {
      const text = typeof body.text === 'string' ? body.text.trim() : '';
      const urn = typeof body.organization_id === 'string' ? body.organization_id : '';
      if (!/^urn:li:organization:\d+$/.test(urn)) {
        return Response.json({ error: 'Choose a company page first.' }, { status: 400 });
      }
      if (!text) return Response.json({ error: 'Write the announcement first.' }, { status: 400 });
      if (text.length > MAX_CHARS) {
        return Response.json({ error: `LinkedIn posts are limited to ${MAX_CHARS} characters.` }, { status: 400 });
      }

      const urns = await administeredUrns(accessToken);
      if (!urns.includes(urn)) {
        return Response.json({ error: 'Your LinkedIn account is not an admin of that page.' }, { status: 403 });
      }

      const postId = await publishPost(urn, text, accessToken);
      return Response.json({
        posted: true,
        post_id: postId,
        post_url: postId ? `https://www.linkedin.com/feed/update/${postId}` : null,
      });
    }

    return Response.json({ error: 'Unknown action.' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}