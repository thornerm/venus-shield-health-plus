import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarCheck, RefreshCw, Scale, ClipboardList, Check } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import StatusPill from '@/components/StatusPill';
import { daysSince, fmtDate, isoDate, daysUntil } from '@/lib/format';
import { listAll } from '@/lib/listAll';

export default function Retainer() {
  const { toast } = useToast();
  const [agents, setAgents] = useState([]);
  const [attestations, setAttestations] = useState([]);
  const [questionnaires, setQuestionnaires] = useState([]);
  const [regulatory, setRegulatory] = useState([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [a, att, q, r] = await Promise.all([
      listAll(base44.entities.Agent),
      listAll(base44.entities.Attestation),
      listAll(base44.entities.Questionnaire),
      listAll(base44.entities.RegulatoryItem),
    ]);
    setAgents(a);
    setAttestations(att.slice().sort((x, y) => new Date(y.attestation_date) - new Date(x.attestation_date)));
    setQuestionnaires(q);
    setRegulatory(r);
    setLoading(false);
  }, []);

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, [load]);

  const due = useMemo(
    () =>
      agents.filter(
        (a) => a.status !== 'retired' && (daysSince(a.last_attested_date) === null || daysSince(a.last_attested_date) > 90)
      ),
    [agents]
  );

  const stateLaw = regulatory.filter((r) => ['CA', 'CO', 'TX', 'ONC'].includes(r.jurisdiction));
  const recentSupport = questionnaires.filter((q) => daysSince(q.received_date) <= 30).length;
  const lastCycle = attestations[0]?.attestation_date;

  const reattestAll = async () => {
    setBusy(true);
    const today = isoDate();
    const next = new Date();
    next.setUTCDate(next.getUTCDate() + 91);
    const records = due.map((a) => ({
      agent_id: a.id,
      agent_name: a.name,
      attestation_date: today,
      attested_by: a.owner_name || 'Dana Whitfield',
      method: 'quarterly_review',
      statement: 'Quarterly re-attestation: scope, data classes, tool permissions and oversight binding confirmed against the register.',
      next_due_date: next.toISOString().slice(0, 10),
      immutable: true,
      retention_until: '2032-10-27',
    }));
    if (records.length) {
      await base44.entities.Attestation.bulkCreate(records);
      await base44.entities.Agent.bulkUpdate(due.map((a) => ({ id: a.id, last_attested_date: today })));
    }
    await load();
    setBusy(false);
    toast({ title: 'Quarterly re-attestation recorded', description: `${records.length} immutable, dated attestation record(s) sealed.` });
  };

  if (loading) return <div className="py-20 text-center text-[12px] text-muted-foreground">Loading the retainer cycle…</div>;

  return (
    <div>
      <PageHeader
        eyebrow="Governance Retainer · Shield Growth"
        title="Retainer cycle"
        description="Quarterly re-attestation, state-law updates and questionnaire support under fair use. The retainer is what keeps date-stamped templates current."
        actions={
          <button onClick={reattestAll} disabled={busy || !due.length} className="inline-flex items-center gap-2 rounded-[3px] bg-primary px-3.5 py-2 text-[12.5px] font-medium text-primary-foreground disabled:opacity-50">
            <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} /> Attest {due.length} due agent(s)
          </button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Due for re-attestation" value={due.length} tone={due.length ? 'danger' : 'ok'} hint={`${agents.filter((a) => a.status !== 'retired').length} agents in scope · 90-day cycle`} />
        <StatCard label="Last cycle" value={lastCycle ? fmtDate(lastCycle, { year: undefined }) : '—'} hint={`${attestations.length} immutable records retained`} />
        <StatCard label="Questionnaire support" value={recentSupport} suffix="/ 3" tone={recentSupport >= 3 ? 'warn' : 'neutral'} hint="Fair use, last 30 days" />
        <StatCard label="State-law updates pending" value={stateLaw.filter((r) => r.baseline_changed).length} tone="warn" hint="Counsel review before delivery" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr]">
        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="flex items-center gap-2 text-[13px] font-medium text-foreground">
              <CalendarCheck className="h-3.5 w-3.5 text-muted-foreground" /> Re-attestation queue
            </h2>
            <span className="text-[11px] text-muted-foreground">Immutable · retained six years</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead>
                <tr className="border-b border-border bg-muted text-left">
                  {['Agent', 'Owner', 'Last attested', 'Overdue by'].map((h) => (
                    <th key={h} className="px-4 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {due.map((a) => {
                  const days = daysSince(a.last_attested_date);
                  return (
                    <tr key={a.id}>
                      <td className="px-4 py-2.5 font-mono text-[11.5px] text-foreground">{a.name}</td>
                      <td className="px-4 py-2.5 text-[11.5px] text-muted-foreground">{a.owner_name || <span className="text-[hsl(var(--theme-destructive-text-1))]">unassigned</span>}</td>
                      <td className="px-4 py-2.5 text-[11.5px] text-muted-foreground">{a.last_attested_date ? fmtDate(a.last_attested_date) : 'never'}</td>
                      <td className="px-4 py-2.5">
                        <StatusPill tone="warning">{days === null ? 'no record' : `${days - 90}d`}</StatusPill>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {!due.length && (
            <p className="flex items-center gap-2 px-4 py-5 text-[12px] text-[hsl(var(--theme-primary-text-1))]">
              <Check className="h-3.5 w-3.5" /> Every agent is attested inside the 90-day window.
            </p>
          )}
        </section>

        <section className="rounded-lg border border-border bg-card p-4">
          <h2 className="text-[13px] font-medium text-foreground">Retainer agreement</h2>
          <dl className="mt-2.5 space-y-2 text-[12px]">
            {[
              ['Plan', 'Governance Retainer · Shield Growth'],
              ['Fee', '$2,500 / month, 3-month minimum'],
              ['Questionnaire support', '3 per month, fair use'],
              ['Re-attestation', 'Quarterly, every agent'],
              ['State-law updates', 'Date-stamped, counsel-reviewed'],
              ['Partner referral', '15% year-1, or 30% off Shield white-label'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b border-dashed border-border pb-1.5">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="text-right text-foreground">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[10.5px] leading-relaxed text-muted-foreground">
            Outside healthcare counsel reviews state-law templates; the Module produces documentation, not legal advice.
          </p>
        </section>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.1fr]">
        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="border-b border-border px-4 py-3">
            <h2 className="flex items-center gap-2 text-[13px] font-medium text-foreground">
              <Scale className="h-3.5 w-3.5 text-muted-foreground" /> State-law tracker
            </h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Re-verified each cycle. Effective dates drive delivery, not marketing.</p>
          </div>
          <ul className="divide-y divide-border">
            {stateLaw.map((r) => (
              <li key={r.id} className="px-4 py-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[12px] leading-snug text-foreground">{r.regulation}</p>
                  <StatusPill tone={r.baseline_changed ? 'warning' : 'neutral'}>{r.jurisdiction}</StatusPill>
                </div>
                <p className="mt-0.5 text-[10.5px] text-muted-foreground">{r.effective_date} · {r.module_artifact}</p>
                <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{r.current_status}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-lg border border-border bg-card p-4">
          <h2 className="flex items-center gap-2 text-[13px] font-medium text-foreground">
            <ClipboardList className="h-3.5 w-3.5 text-muted-foreground" /> Cycle timeline
          </h2>
          <ol className="mt-3 space-y-3">
            {[
              ['Week 1', 'Register reconciled against read-only connectors; unowned agents escalated.'],
              ['Week 2', 'Questionnaire support: intake, library match, human review, export.'],
              ['Week 4', 'Quarterly re-attestation sealed for every agent; gaps reported to the COO.'],
              ['Week 6', 'State-law re-verification; add-on templates date-stamped and reissued where changed.'],
              ['Week 8', 'Evidence pack regenerated and Trust Page link rotated for the next review.'],
              ['Quarter close', 'Deal outcome logged; KPI review with the client and the partner channel.'],
            ].map(([when, what], i) => (
              <li key={when} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent font-mono text-[9.5px] text-primary">{i + 1}</span>
                  {i < 5 && <span className="mt-1 w-px flex-1 bg-border" />}
                </div>
                <div className="pb-1">
                  <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">{when}</p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-foreground">{what}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="mt-6 overflow-hidden rounded-lg border border-border bg-card">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-[13px] font-medium text-foreground">Questionnaire support — last 30 days</h2>
        </div>
        <ul className="divide-y divide-border">
          {questionnaires
            .filter((q) => daysSince(q.received_date) <= 45)
            .map((q) => (
              <li key={q.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <div>
                  <p className="text-[12px] text-foreground">{q.hospital_name} · {q.title}</p>
                  <p className="text-[10.5px] text-muted-foreground">{q.question_count} questions · received {fmtDate(q.received_date)} · due {fmtDate(q.due_date)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusPill tone={q.status === 'approved' ? 'ok' : 'info'}>{q.status.replace('_', ' ')}</StatusPill>
                  {q.due_date && daysUntil(q.due_date) >= 0 && <span className="font-mono text-[10.5px] text-muted-foreground">{daysUntil(q.due_date)}d</span>}
                </div>
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}