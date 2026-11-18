import { useState } from 'react';
import { Paperclip, RefreshCw } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import StatusPill from '@/components/StatusPill';
import FileAccessButtons from '@/components/evidence/FileAccessButtons';

export const REVIEW_LABEL = {
  pending_check: ['Awaiting review', 'neutral'],
  incomplete: ['Incomplete', 'warning'],
  reminder_sent: ['Action needed', 'warning'],
  pending_verification: ['In verification', 'info'],
  verified: ['Verified', 'ok'],
  needs_refresh: ['Needs refresh', 'warning'],
  rejected: ['Rejected', 'critical'],
};

const iso = () => new Date().toISOString().slice(0, 10);

export default function EvidenceCard({ item, onChanged }) {
  const [reply, setReply] = useState(item.vendor_response || '');
  const [busy, setBusy] = useState(false);
  const [label, tone] = REVIEW_LABEL[item.review_status] || REVIEW_LABEL.pending_check;
  const missing = item.missing_requirements || [];

  const sendReply = async () => {
    setBusy(true);
    await base44.entities.EvidenceItem.update(item.id, { vendor_response: reply, vendor_response_date: iso() });
    setBusy(false);
    onChanged();
  };

  const replaceFile = async (file) => {
    if (!file) return;
    setBusy(true);
    const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
    await base44.entities.EvidenceItem.update(item.id, { file_url: file_uri, review_status: 'pending_check' });
    setBusy(false);
    onChanged();
  };

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[13px] font-medium text-foreground">{item.title}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {item.type?.replace('_', ' ')}
            {item.valid_until ? ` · valid until ${item.valid_until}` : ''}
          </p>
        </div>
        <StatusPill tone={tone}>{label}</StatusPill>
      </div>

      {(item.review_note || missing.length > 0) && (
        <div className="mt-3 rounded-[3px] bg-muted p-3 text-[12px] text-foreground">
          <p className="mb-1 text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Reviewer notes</p>
          {item.review_note && <p>{item.review_note}</p>}
          {missing.length > 0 && (
            <ul className="mt-1 list-disc pl-4">
              {missing.map((m) => <li key={m}>{m}</li>)}
            </ul>
          )}
        </div>
      )}

      <div className="mt-3">
        <textarea
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          rows={2}
          placeholder="Reply to the reviewer…"
          className="w-full rounded-[3px] border border-border bg-white px-2.5 py-1.5 text-[12.5px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11.5px] text-primary hover:underline">
            {item.file_url ? <RefreshCw className="h-3.5 w-3.5" /> : <Paperclip className="h-3.5 w-3.5" />}
            {item.file_url ? 'Replace file' : 'Attach file'}
            <input type="file" className="hidden" disabled={busy} onChange={(e) => replaceFile(e.target.files?.[0])} />
          </label>
          <div className="flex items-center gap-3">
            <FileAccessButtons item={item} role="vendor" source="vendor_portal" />
            {item.vendor_response_date && <span className="text-[10.5px] text-muted-foreground">Last reply {item.vendor_response_date}</span>}
            <button
              onClick={sendReply}
              disabled={busy || !reply.trim() || reply === item.vendor_response}
              className="rounded-[3px] bg-primary px-3 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40"
            >
              {busy ? 'Saving…' : 'Send reply'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}