import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, FileSignature, Plug, ClipboardList, FileCheck2, AlertTriangle } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import PageHeader from '@/components/PageHeader';
import StatusPill from '@/components/StatusPill';
import { fmtDate, fmtDateTime, isoDate } from '@/lib/format';
import { pushToSheet } from '@/lib/sheetsSync';

const input = 'w-full rounded-[3px] border border-border bg-white px-2.5 py-1.5 text-[12.5px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15';
const label = 'mb-1 block text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground';

const PLAN_LABEL = {
  deal_readiness_sprint: 'AI Deal-Readiness Sprint — $4,500 fixed, 3 weeks',
  retainer_starter: 'Governance Retainer — Shield Starter',
  retainer_growth: 'Governance Retainer — Shield Growth',
};

const EMPTY = {
  client_name: '', contact_name: '', contact_email: '', plan: 'deal_readiness_sprint',
  deal_value: '180000', hospital_name: '', review_deadline: '', notes: '',
  signature_name: '', signature_title: '', acknowledge: false,
};

const PAGE = 20;

const CHECKLIST = [
  { n: 1, title: 'BAA + SOW signed inline', detail: 'Signature is recorded with name, title and timestamp.', to: null },
  { n: 2, title: 'Read-only connector setup', detail: 'Under 15 minutes by OAuth or scoped API key; scopes shown before connecting.', to: '/register' },
  { n: 3, title: 'Agent discovery sync', detail: 'Upstream additions and removals appear within 24 hours.', to: '/register' },
  { n: 4, title: 'Policy pack generation', detail: 'Six templates plus add-ons, owner-approved and delivered in 10 business days.', to: '/policies' },
  { n: 5, title: 'Questionnaire intake', detail: 'Upload the hospital instrument; preview detected and matched counts.', to: '/questionnaires' },
  { n: 6, title: 'Evidence pack + Trust Page', detail: 'Pack under 60 seconds; 30-day read-only link with an access log.', to: '/evidence' },
];

export default function DealIntake() {
  const { toast } = useToast();
  const [form, setForm] = useState(EMPTY);
  const [intakes, setIntakes] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const page = await base44.entities.DealIntake.filter({}, { sort: '-created_date', limit: PAGE });
    setIntakes(page.items || []);
    setCursor(page.next_cursor || null);
    setHasMore(Boolean(page.has_more));
    setLoading(false);
  }, []);

  const loadMore = async () => {
    setLoadingMore(true);
    const page = await base44.entities.DealIntake.filter({}, { sort: '-created_date', limit: PAGE, cursor });
    setIntakes((prev) => [...prev, ...(page.items || [])]);
    setCursor(page.next_cursor || null);
    setHasMore(Boolean(page.has_more));
    setLoadingMore(false);
  };

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, [load]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const sign = async () => {
    if (!form.client_name.trim() || !form.signature_name.trim() || !form.acknowledge) return;
    setBusy(true);
    const now = new Date().toISOString();
    const created = await base44.entities.DealIntake.create({
      client_name: form.client_name,
      contact_name: form.contact_name,
      contact_email: form.contact_email,
      plan: form.plan,
      deal_value: Number(form.deal_value) || 0,
      hospital_name: form.hospital_name,
      review_deadline: form.review_deadline || null,
      kickoff_date: isoDate(),
      signature_name: form.signature_name,
      signature_title: form.signature_title,
      baa_signed_at: now,
      sow_signed_at: now,
      status: 'signed',
      notes: form.notes,
    });
    pushToSheet('deal', created.id);
    if (typeof window !== 'undefined' && window.gtag) {
      window.gtag('event', 'conversion', {
        send_to: 'AW-18623333163/wFWtCNfZjcgdEKuGprBF',
        value: Number(created.deal_value) || 0,
        currency: 'USD',
        transaction_id: created.id,
      });
    }
    await load();
    setBusy(false);
    setForm(EMPTY);
    toast({
      title: 'BAA and SOW signed',
      description: 'Kickoff recorded. Next: connect a read-only connector — the register is the first deliverable.',
    });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Deal Rescue · intake to kickoff"
        title="Deal intake"
        description="The triggering case: a hospital AI vendor assessment that gates a pilot conversion. BAA and SOW are signed inline; the clock starts at signature."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
        <section className="rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="flex items-center gap-2 text-[13px] font-medium text-foreground">
              <FileSignature className="h-3.5 w-3.5 text-muted-foreground" /> New intake
            </h2>
            <StatusPill tone="warning">e-signature recorded inline</StatusPill>
          </div>
          <div className="space-y-3 px-4 py-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={label}>Client</label>
                <input value={form.client_name} onChange={set('client_name')} placeholder="Meridian Health AI" className={input} />
              </div>
              <div>
                <label className={label}>Primary contact</label>
                <input value={form.contact_name} onChange={set('contact_name')} placeholder="Dana Whitfield, COO" className={input} />
              </div>
              <div>
                <label className={label}>Contact email</label>
                <input value={form.contact_email} onChange={set('contact_email')} placeholder="dana@client.com" className={input} />
              </div>
              <div>
                <label className={label}>Plan</label>
                <select value={form.plan} onChange={set('plan')} className={input}>
                  {Object.entries(PLAN_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={label}>Hospital in review</label>
                <input value={form.hospital_name} onChange={set('hospital_name')} placeholder="Bayview Health" className={input} />
              </div>
              <div>
                <label className={label}>Review deadline</label>
                <input type="date" value={form.review_deadline} onChange={set('review_deadline')} className={input} />
              </div>
              <div>
                <label className={label}>Deal value at stake (USD)</label>
                <input value={form.deal_value} onChange={set('deal_value')} placeholder="180000" className={input} />
              </div>
              <div>
                <label className={label}>Kickoff date</label>
                <input value={isoDate()} disabled className={`${input} bg-muted text-muted-foreground`} />
              </div>
            </div>

            <div>
              <label className={label}>Notes</label>
              <textarea value={form.notes} onChange={set('notes')} rows={2} placeholder="140-question assessment, 10 business days, gating a pilot conversion." className={input} />
            </div>

            <div className="rounded-[3px] border border-border bg-muted p-3">
              <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Inline signature</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                Signing records a Business Associate Agreement and a Statement of Work against this workspace. Shield is read-only and
                metadata-first; it stores no PHI and never sits in the production request path.
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className={label}>Full name</label>
                  <input value={form.signature_name} onChange={set('signature_name')} placeholder="Dana Whitfield" className={input} />
                </div>
                <div>
                  <label className={label}>Title</label>
                  <input value={form.signature_title} onChange={set('signature_title')} placeholder="COO" className={input} />
                </div>
              </div>
              <label className="mt-2.5 flex items-start gap-2 text-[11.5px] leading-snug text-foreground">
                <input
                  type="checkbox"
                  checked={form.acknowledge}
                  onChange={(e) => setForm({ ...form, acknowledge: e.target.checked })}
                  className="mt-0.5 h-3.5 w-3.5 rounded-[2px] border-border"
                />
                I sign the BAA and SOW on behalf of this client, and I understand outputs are compliance documentation, not legal advice.
              </label>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3">
            <p className="text-[10.5px] text-muted-foreground">Kickoff clock starts at signature.</p>
            <button
              onClick={sign}
              disabled={busy || !form.client_name.trim() || !form.signature_name.trim() || !form.acknowledge}
              className="inline-flex items-center gap-1.5 rounded-[3px] bg-primary px-3.5 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40"
            >
              <Check className="h-3.5 w-3.5" /> Sign &amp; start kickoff
            </button>
          </div>
        </section>

        <div className="space-y-4">
          <section className="rounded-lg border border-border bg-card p-4">
            <h2 className="text-[13px] font-medium text-foreground">Kickoff sequence</h2>
            <ol className="mt-3 space-y-3">
              {CHECKLIST.map((c) => (
                <li key={c.n} className="flex gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-[9.5px] text-primary">{c.n}</span>
                  <div className="min-w-0">
                    <p className="text-[12px] text-foreground">{c.title}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{c.detail}</p>
                    {c.to && (
                      <Link to={c.to} className="mt-0.5 inline-flex items-center gap-1 text-[10.5px] text-primary hover:underline">
                        Open <ArrowRight className="h-2.5 w-2.5" />
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-lg border border-border bg-card">
            <div className="border-b border-border px-4 py-3">
              <h2 className="text-[13px] font-medium text-foreground">Signed intakes</h2>
            </div>
            <ul className="divide-y divide-border">
              {intakes.map((i) => (
                <li key={i.id} className="px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-medium text-foreground">{i.client_name}</p>
                      <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                        {i.hospital_name || 'hospital not recorded'} · {i.deal_value ? `$${Number(i.deal_value).toLocaleString()}` : 'value n/a'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {i.is_critical && <StatusPill tone="critical">critical</StatusPill>}
                      <StatusPill tone={i.baa_signed_at ? 'ok' : 'warning'}>{i.status.replace('_', ' ')}</StatusPill>
                    </div>
                  </div>
                  <button
                    onClick={async () => { await base44.entities.DealIntake.update(i.id, { is_critical: !i.is_critical }); pushToSheet('deal', i.id); await load(); }}
                    className="mt-1 text-[10.5px] text-primary hover:underline"
                  >
                    {i.is_critical ? 'Clear critical flag' : 'Mark as critical'}
                  </button>
                  <p className="mt-1 text-[10.5px] text-muted-foreground">
                    Signed by {i.signature_name || '—'}{i.signature_title ? `, ${i.signature_title}` : ''} · {i.baa_signed_at ? fmtDateTime(i.baa_signed_at) : 'not signed'}
                  </p>
                  <p className="text-[10.5px] text-muted-foreground">
                    Kickoff {fmtDate(i.kickoff_date)} · review window closes {fmtDate(i.review_deadline)}
                  </p>
                </li>
              ))}
              {!loading && !intakes.length && (
                <li className="px-4 py-6 text-center text-[12px] text-muted-foreground">No intakes signed yet.</li>
              )}
            </ul>
            {hasMore && (
              <div className="border-t border-border px-4 py-2">
                <button onClick={loadMore} disabled={loadingMore} className="text-[11px] text-primary hover:underline disabled:opacity-50">
                  {loadingMore ? 'Loading…' : 'Load more intakes'}
                </button>
              </div>
            )}
          </section>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { icon: Plug, label: 'Connector setup', value: '< 15 min', note: 'Read-only OAuth or scoped key; no write permissions requested.' },
          { icon: ClipboardList, label: 'Policy pack delivery', value: '10 business days', note: 'Consultant-edited, version-stamped, owner-approved.' },
          { icon: FileCheck2, label: 'Evidence pack', value: '< 60 s', note: 'Traceability from requirement to last-reviewed date.' },
        ].map((c) => (
          <div key={c.label} className="rounded-lg border border-border bg-card p-4">
            <c.icon className="h-3.5 w-3.5 text-muted-foreground" />
            <p className="mt-2 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{c.label}</p>
            <p className="mt-1 font-mono text-[15px] text-foreground">{c.value}</p>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{c.note}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-[hsl(var(--theme-ring-border-1))] bg-[hsl(var(--theme-muted-background-2))] px-4 py-3">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[hsl(var(--theme-foreground-text-1))]" />
        <p className="text-[11.5px] leading-relaxed text-[hsl(var(--theme-foreground-text-1))]">
          Signature capture here records intent inside the workspace. Counter-signed legal instruments remain in the contract file;
          the Module references them and never substitutes for them.
        </p>
      </div>
    </div>
  );
}