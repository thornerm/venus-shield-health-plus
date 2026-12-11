import { useEffect, useState } from 'react';
import { CheckCircle2, FileDown, FileText, History, Save, Send } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import StatusPill from '@/components/StatusPill';
import { fmtDate } from '@/lib/format';
import { POLICY_STATUS_LABEL } from '@/lib/constants';
import { downloadDoc } from '@/lib/format';
import { exportPolicyPdf } from '@/lib/pdf';

const input = 'w-full rounded-[3px] border border-border bg-white px-2.5 py-1.5 text-[12.5px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15';

export default function PolicyDialog({ policy, versions, bindings, open, onOpenChange, onSaveVersion, onApprove, onDeliver, busy }) {
  const [body, setBody] = useState('');
  const [owner, setOwner] = useState('');

  useEffect(() => {
    setBody(policy?.body || '');
    setOwner(policy?.owner_name || '');
  }, [policy]);

  if (!policy) return null;
  const history = versions.filter((v) => v.policy_id === policy.id);
  const boundAgents = bindings.filter((b) => b.policy_id === policy.id && b.status === 'bound');
  const gapAgents = bindings.filter((b) => b.policy_id === policy.id && b.status === 'gap');
  const dirty = body !== (policy.body || '');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto border-border p-0 sm:max-w-3xl">
        <DialogHeader className="border-b border-border px-5 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">{policy.code}</span>
            <StatusPill tone={policy.status === 'approved' || policy.status === 'delivered' ? 'ok' : policy.status === 'in_review' ? 'warning' : 'neutral'}>
              {POLICY_STATUS_LABEL[policy.status]}
            </StatusPill>
            <span className="font-mono text-[10.5px] text-muted-foreground">{policy.current_version}</span>
          </div>
          <DialogTitle className="mt-1 font-display text-[22px] font-normal leading-tight text-foreground">{policy.title}</DialogTitle>
          <DialogDescription className="text-[11.5px] leading-relaxed text-muted-foreground">
            {policy.summary}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-5 px-5 py-4 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h4 className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                <FileText className="h-3.5 w-3.5" /> Policy body (consultant edit)
              </h4>
              <span className="text-[10.5px] text-muted-foreground">{new Date().toLocaleDateString('en-US')}</span>
            </div>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={16}
              className="w-full rounded-[3px] border border-border bg-white px-3 py-2 font-mono text-[11.5px] leading-relaxed text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                disabled={!dirty || busy}
                onClick={() => onSaveVersion(policy, body, owner)}
                className="inline-flex items-center gap-1.5 rounded-[3px] bg-primary px-3 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40"
              >
                <Save className="h-3.5 w-3.5" /> Save version
              </button>
              <button
                onClick={() => {
                  downloadDoc(policy.title, `<pre>${(body || '').replace(/</g, '&lt;')}</pre>`);
                }}
                className="inline-flex items-center gap-1.5 rounded-[3px] border border-border px-3 py-1.5 text-[12px] text-foreground hover:bg-muted"
              >
                <FileDown className="h-3.5 w-3.5" /> DOCX
              </button>
              <button
                onClick={() => exportPolicyPdf({ ...policy, body })}
                className="inline-flex items-center gap-1.5 rounded-[3px] border border-border px-3 py-1.5 text-[12px] text-foreground hover:bg-muted"
              >
                <FileDown className="h-3.5 w-3.5" /> PDF
              </button>
            </div>
            {dirty && (
              <p className="mt-1.5 text-[10.5px] text-[hsl(var(--theme-foreground-text-1))]">Unsaved edits — saving creates a new immutable version and returns the policy to review.</p>
            )}
          </div>

          <div className="space-y-4">
            <section>
              <h4 className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Ownership &amp; approval</h4>
              <div className="mt-2 flex gap-2">
                <input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="Named policy owner" className={input} />
              </div>
              <dl className="mt-2 space-y-1.5 text-[11.5px]">
                <div className="flex justify-between"><dt className="text-muted-foreground">Approved</dt><dd className="text-foreground">{policy.approval_date ? fmtDate(policy.approval_date) : 'Not yet'}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Delivered</dt><dd className="text-foreground">{policy.delivered_at ? fmtDate(policy.delivered_at) : '—'}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Last reviewed</dt><dd className="text-foreground">{fmtDate(policy.last_reviewed_date)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Retention</dt><dd className="text-foreground">to 2032-10-27</dd></div>
              </dl>
              <div className="mt-2.5 flex flex-col gap-1.5">
                <button
                  disabled={busy || policy.status === 'approved' || policy.status === 'delivered'}
                  onClick={() => onApprove(policy, owner)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-[3px] bg-primary px-3 py-1.5 text-[12px] font-medium text-white disabled:opacity-40"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Record owner approval
                </button>
                <button
                  disabled={busy || policy.status !== 'approved'}
                  onClick={() => onDeliver(policy)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-[3px] border border-border px-3 py-1.5 text-[12px] text-foreground disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" /> Mark delivered (10 business days)
                </button>
              </div>
            </section>

            <section>
              <h4 className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Binding coverage</h4>
              <p className="mt-1 text-[11.5px] text-foreground">
                {boundAgents.length} agent(s) bound{gapAgents.length ? ` · ${gapAgents.length} gap(s)` : ''}
              </p>
              <ul className="mt-1.5 space-y-1">
                {gapAgents.slice(0, 4).map((b) => (
                  <li key={b.id} className="text-[11px] text-[hsl(var(--theme-destructive-text-1))]">{b.agent_name} — gap</li>
                ))}
              </ul>
              <p className="mt-1.5 text-[10.5px] leading-snug text-muted-foreground">
                Bindings live on the agent register. Required bindings come from the PRD; others are PROPOSED.
              </p>
            </section>

            <section>
              <h4 className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                <History className="h-3.5 w-3.5" /> Version history
              </h4>
              <ul className="mt-1.5 divide-y divide-border rounded-[3px] border border-border">
                {history.map((v) => (
                  <li key={v.id} className="px-2.5 py-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] text-foreground">{v.version}</span>
                      <span className="text-[10px] text-muted-foreground">{fmtDate(v.approved_date || v.created_date)}</span>
                    </div>
                    <p className="mt-0.5 text-[10.5px] leading-snug text-muted-foreground">{v.change_summary}</p>
                    <p className="mt-0.5 text-[10px] text-muted-foreground">
                      {v.edited_by}{v.approved_by ? ` · approved by ${v.approved_by}` : ''} · immutable
                    </p>
                  </li>
                ))}
                {!history.length && <li className="px-2.5 py-2 text-[11px] text-muted-foreground">No versions recorded.</li>}
              </ul>
            </section>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}