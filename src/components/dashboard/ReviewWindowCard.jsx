import { Clock, FileCheck2, ShieldCheck } from 'lucide-react';
import { daysUntil, fmtDate } from '@/lib/format';

export default function ReviewWindowCard({ questionnaire, pack, share, sprint }) {
  const due = questionnaire?.due_date ? daysUntil(questionnaire.due_date) : null;
  const total = questionnaire?.question_count || 0;
  const bars = [
    { label: 'Answered', value: questionnaire?.answered_count || 0, tone: 'bg-[#067647]' },
    { label: 'Needs evidence', value: questionnaire?.needs_evidence_count || 0, tone: 'bg-[#B54708]' },
    { label: 'Needs input (CTO)', value: questionnaire?.needs_input_count || 0, tone: 'bg-primary' },
    { label: 'Unmatched', value: questionnaire?.unmatched_count || 0, tone: 'bg-[#98A2B3]' },
  ];

  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="border-b border-border px-4 py-3">
        <h2 className="text-[13px] font-medium tracking-[-0.01em] text-foreground">Live review window</h2>
      </div>
      <div className="p-4">
        {questionnaire ? (
          <>
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] text-muted-foreground">{questionnaire.hospital_name} · {questionnaire.title}</p>
                <p className="mt-1 font-display text-[32px] leading-none text-foreground">
                  {due !== null ? due : '—'}{' '}
                  <span className="font-body text-[12px] font-normal tracking-normal text-muted-foreground">days left</span>
                </p>
              </div>
              <div className="rounded-[3px] bg-[hsl(var(--theme-background-background-1))] px-2 py-1 text-[10px] font-medium uppercase tracking-[0.1em] text-[hsl(var(--theme-foreground-text-1))] ring-1 ring-[hsl(var(--theme-ring-ring-1))]">
                Due {fmtDate(questionnaire.due_date)}
              </div>
            </div>

            <div className="mt-4 flex h-1.5 w-full overflow-hidden rounded-full bg-secondary">
              {bars.map((b) => (
                <div key={b.label} className={b.tone} style={{ width: `${total ? (b.value / total) * 100 : 0}%` }} />
              ))}
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5">
              {bars.map((b) => (
                <div key={b.label} className="flex items-center justify-between border-b border-dashed border-border/70 pb-1.5">
                  <dt className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                    <span className={`h-1.5 w-1.5 rounded-full ${b.tone}`} />
                    {b.label}
                  </dt>
                  <dd className="font-mono text-[12px] text-foreground">{b.value}</dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <p className="py-6 text-center text-[12px] text-muted-foreground">No live questionnaire.</p>
        )}

        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between rounded-[3px] border border-border px-2.5 py-2">
            <span className="flex items-center gap-2 text-[12px] text-foreground">
              <FileCheck2 className="h-3.5 w-3.5 text-muted-foreground" /> Evidence pack
            </span>
            <span className="font-mono text-[11px] text-[hsl(var(--theme-primary-text-1))]">
              {pack ? `${pack.version} · ${pack.coverage_percent}%` : 'not generated'}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-[3px] border border-border px-2.5 py-2">
            <span className="flex items-center gap-2 text-[12px] text-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" /> Trust page
            </span>
            <span className="font-mono text-[11px] text-muted-foreground">
              {share ? `${share.view_count} views · ${daysUntil(share.expires_date)}d left` : 'not shared'}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-[3px] border border-border px-2.5 py-2">
            <span className="flex items-center gap-2 text-[12px] text-foreground">
              <Clock className="h-3.5 w-3.5 text-muted-foreground" /> Kickoff → pack
            </span>
            <span className="font-mono text-[11px] text-muted-foreground">
              {sprint?.business_days_to_pack ? `${sprint.business_days_to_pack}d / target 15` : 'in progress'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}