import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import nodemailer from 'npm:nodemailer@6.9.16';
import { listAll } from '../../shared/listAll.ts';

const APP_URL = 'https://healthcare-us-module-copy-0e0e4837.base44.app';
const REVIEW_CADENCE_DAYS = 365;
const REVIEW_WINDOW_DAYS = 30;
const DAY_MS = 86400000;

function toIso(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function collectRows(policies) {
  const now = Date.now();
  const rows = [];
  for (const p of policies) {
    const anchor = p.last_reviewed_date || p.approval_date || p.created_date;
    const anchorMs = anchor ? new Date(anchor).getTime() : NaN;
    if (Number.isNaN(anchorMs)) continue;
    const dueMs = anchorMs + REVIEW_CADENCE_DAYS * DAY_MS;
    const daysLeft = Math.ceil((dueMs - now) / DAY_MS);
    const reasons = [];
    if (p.status === 'in_review') reasons.push('Waiting on manual review and owner approval');
    if (daysLeft <= REVIEW_WINDOW_DAYS) {
      const n = Math.abs(daysLeft);
      reasons.push(
        daysLeft < 0
          ? `Annual review overdue by ${n} day${n === 1 ? '' : 's'}`
          : `Annual review due in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`
      );
    }
    if (reasons.length) {
      rows.push({
        code: p.code || 'no code',
        title: p.title || 'Untitled policy',
        owner: p.owner_name || 'no named owner',
        status: p.status || 'draft',
        review_due: toIso(dueMs),
        days_left: daysLeft,
        reasons,
      });
    }
  }
  return rows.sort((a, b) => a.days_left - b.days_left);
}

function buildHtml(rows) {
  const body = rows
    .map(
      (r) => `
      <tr>
        <td style="padding:14px 16px;border-bottom:1px solid #e5e7eb;vertical-align:top;">
          <div style="font:600 13px 'Inter',Arial,sans-serif;color:#0b2c65;">${esc(r.title)}</div>
          <div style="font:400 11px 'Inter',Arial,sans-serif;color:#65758b;padding-top:3px;">${esc(r.code)} &middot; owner ${esc(r.owner)} &middot; ${esc(r.status.replace('_', ' '))}</div>
        </td>
        <td style="padding:14px 16px;border-bottom:1px solid #e5e7eb;vertical-align:top;font:400 12px 'Inter',Arial,sans-serif;color:#05603a;line-height:1.55;">
          ${r.reasons.map(esc).join('<br/>')}
        </td>
        <td style="padding:14px 16px;border-bottom:1px solid #e5e7eb;vertical-align:top;font:400 12px 'Inter',Arial,sans-serif;color:#65758b;white-space:nowrap;">${esc(r.review_due)}</td>
      </tr>`
    )
    .join('');

  return `<!doctype html>
<html><body style="margin:0;padding:0;background:#f6f7f9;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f7f9;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%;background:#ffffff;border:1px solid #e5e7eb;border-radius:3px;overflow:hidden;">
        <tr>
          <td style="background:#0b2c65;padding:20px 28px;">
            <img src="https://media.base44.com/images/public/6ae115c8a5ad37d75ae8c33e/c7558a783_logo.png" width="26" height="26" alt="Venus Shield + Health" style="display:inline-block;vertical-align:middle;border:0;" />
            <span style="font:600 15px 'Inter',Arial,sans-serif;color:#ffffff;padding-left:10px;vertical-align:middle;">Venus Shield + Health</span>
            <div style="font:400 10px 'Inter',Arial,sans-serif;color:#c7d2e4;letter-spacing:2px;text-transform:uppercase;padding-top:8px;">Policy review alert</div>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 28px 6px 28px;">
            <div style="font:700 24px 'Inter',Arial,sans-serif;color:#05603a;line-height:1.2;">${rows.length} polic${rows.length === 1 ? 'y needs' : 'ies need'} attention</div>
            <div style="font:400 13px 'Inter',Arial,sans-serif;color:#65758b;padding-top:8px;line-height:1.6;">Policies in the library that are nearing their review expiry or waiting on a manual review.</div>
          </td>
        </tr>
        <tr>
          <td style="padding:18px 28px 8px 28px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
              <tr>
                <td style="padding:0 16px 8px 16px;font:500 10px 'Inter',Arial,sans-serif;color:#65758b;letter-spacing:1px;text-transform:uppercase;">Policy</td>
                <td style="padding:0 16px 8px 16px;font:500 10px 'Inter',Arial,sans-serif;color:#65758b;letter-spacing:1px;text-transform:uppercase;">Why</td>
                <td style="padding:0 16px 8px 16px;font:500 10px 'Inter',Arial,sans-serif;color:#65758b;letter-spacing:1px;text-transform:uppercase;">Review due</td>
              </tr>
              ${body}
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:22px 28px 28px 28px;">
            <a href="${APP_URL}/policies" style="display:inline-block;background:#0b2c65;color:#ffffff;font:600 13px 'Inter',Arial,sans-serif;text-decoration:none;padding:11px 20px;border-radius:3px;">Open the policy library</a>
          </td>
        </tr>
        <tr>
          <td style="padding:16px 28px 22px 28px;border-top:1px solid #e5e7eb;font:400 11px 'Inter',Arial,sans-serif;color:#65758b;line-height:1.6;">Sent automatically by the Healthcare (US) Module. Compliance documentation, not legal advice.</td>
        </tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));

    const policies = await listAll(base44.asServiceRole.entities.Policy);
    const rows = collectRows(policies);
    if (rows.length === 0) {
      return Response.json({ sent: false, reason: 'no_policies_need_attention', checked: policies.length });
    }

    const users = await base44.asServiceRole.entities.User.list();
    const recipients = [...new Set(users.map((u) => u.email).filter(Boolean))];
    if (recipients.length === 0) {
      return Response.json({ sent: false, reason: 'no_team_recipients', checked: policies.length });
    }

    const subject = `Policy review alert: ${rows.length} polic${rows.length === 1 ? 'y needs' : 'ies need'} attention`;
    const html = buildHtml(rows);

    if (body?.dry_run === true) {
      return Response.json({ sent: false, dry_run: true, subject, recipients, items: rows });
    }

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('gmail');
    const transport = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'windows' });
    const info = await transport.sendMail({ to: recipients.join(', '), subject, html });
    const raw = info.message.toString('base64url');

    const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) {
      const detail = await res.text();
      return Response.json({ error: `Gmail send failed (${res.status}): ${detail}` }, { status: 502 });
    }

    return Response.json({ sent: true, recipients: recipients.length, items: rows.length, subject });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}