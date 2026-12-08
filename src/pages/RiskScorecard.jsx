import { Link } from 'react-router-dom';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import useGovernanceOverview from '@/components/dashboard/useGovernanceOverview';
import useEvidenceRisk from '@/components/risk/useEvidenceRisk';
import RiskScorecardPanel from '@/components/risk/RiskScorecardPanel';
import EvidenceRiskPanel from '@/components/risk/EvidenceRiskPanel';
import GovernanceTrend from '@/components/dashboard/GovernanceTrend';

const tone = (score) => (score >= 80 ? 'ok' : score >= 50 ? 'warn' : 'danger');

export default function RiskScorecard() {
  const governance = useGovernanceOverview();
  const evidence = useEvidenceRisk();
  const g = governance.data;
  const e = evidence.data;

  const controls = [
    ...(g ? g.controls.map(([label, score], index) => ({ id: `g-${index}`, label, score, group: 'Governance' })) : []),
    ...(e ? e.controls.map((c) => ({ ...c, group: 'Evidence' })) : []),
  ];
  const overall = controls.length ? Math.round(controls.reduce((sum, c) => sum + c.score, 0) / controls.length) : 0;
  const blocked = g ? g.days.reduce((sum, d) => sum + d.blocked, 0) : 0;
  const held = g ? g.days.reduce((sum, d) => sum + d.approval_required, 0) : 0;
  const allowed = g ? g.days.reduce((sum, d) => sum + d.allow, 0) : 0;

  const loading = governance.isLoading || evidence.isLoading;
  const failed = governance.isError || evidence.isError;
  const empty = !loading && !failed && !g?.total && !e?.total;

  return (
    <div>
      <PageHeader
        eyebrow="Program oversight"
        title="Risk scorecard"
        description="Governance controls and evidence health in one view, with the decisions that were blocked or held over the last 14 days. Every figure is computed from your stored passports, policies, evidence items and action records."
        actions={
          <>
            <Link to="/runtime-governance" className="inline-flex items-center gap-2 rounded-[3px] border border-border bg-card px-3.5 py-2 text-[12.5px] font-medium text-foreground transition-colors hover:bg-muted">
              Runtime governance
            </Link>
            <Link to="/evidence" className="inline-flex items-center gap-2 rounded-[3px] border border-border bg-card px-3.5 py-2 text-[12.5px] font-medium text-foreground transition-colors hover:bg-muted">
              Evidence packs
            </Link>
          </>
        }
      />

      {loading && <p className="py-16 text-center text-[12px] text-muted-foreground">Computing risk scorecard…</p>}

      {!loading && failed && (
        <p className="rounded-lg border border-border bg-card px-4 py-3 text-[12px] text-destructive">
          The risk data could not be loaded. Try again in a moment.
        </p>
      )}

      {empty && (
        <div className="rounded-lg border border-dashed border-border bg-card/60 px-4 py-8 text-center">
          <p className="text-[13px] font-medium text-foreground">Nothing to score yet</p>
          <p className="mx-auto mt-1 max-w-md text-[11.5px] leading-relaxed text-muted-foreground">
            The scorecard fills in once agent passports, policies, evidence items or governed actions exist.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <Link to="/register" className="rounded-[3px] bg-primary px-3 py-1.5 text-[12px] font-medium text-primary-foreground transition-opacity hover:opacity-90">
              Register an agent
            </Link>
            <Link to="/evidence" className="rounded-[3px] border border-border bg-card px-3 py-1.5 text-[12px] font-medium text-foreground transition-colors hover:bg-muted">
              Add evidence
            </Link>
          </div>
        </div>
      )}

      {!loading && !failed && !empty && (
        <>
          {g?.truncated && (
            <p className="mb-4 text-[11.5px] text-destructive">Some governance analytics groups were cut at the result limit, so the trend is partial.</p>
          )}

          <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Composite risk readiness" value={overall} suffix="%" tone={tone(overall)} hint={`${controls.length} controls across governance and evidence`} />
            <StatCard label="Blocked actions" value={blocked} suffix="in 14 days" tone={blocked ? 'danger' : 'ok'} hint={`${held} held for approval · ${allowed} allowed`} />
            <StatCard label="Evidence current" value={e?.currentPct ?? 0} suffix="%" tone={tone(e?.currentPct ?? 0)} hint={`${e?.current ?? 0} of ${e?.total ?? 0} items inside validity`} />
            <StatCard label="Bindings bound" value={e?.boundPct ?? 0} suffix="%" tone={tone(e?.boundPct ?? 0)} hint={`${e?.gap ?? 0} gap(s) across ${e?.bindings ?? 0} bindings`} />
          </div>

          <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <RiskScorecardPanel overall={overall} controls={controls} />
            </div>
            <EvidenceRiskPanel data={e} />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <GovernanceTrend days={g?.days || []} />
            </div>
            <section className="rounded-lg border border-border bg-card">
              <div className="border-b border-border px-4 py-3">
                <h2 className="text-[13px] font-medium tracking-[-0.01em] text-foreground">Decision mix, last 14 days</h2>
              </div>
              <ul className="divide-y divide-border">
                {[
                  { label: 'Blocked by policy', value: blocked, dot: 'bg-[#B42318]' },
                  { label: 'Held for approval', value: held, dot: 'bg-[#B54708]' },
                  { label: 'Allowed', value: allowed, dot: 'bg-[#067647]' },
                ].map((row) => (
                  <li key={row.label} className="flex items-center justify-between gap-3 px-4 py-3">
                    <span className="flex items-center gap-2 text-[12px] text-foreground">
                      <span className={`h-1.5 w-1.5 rounded-full ${row.dot}`} />
                      {row.label}
                    </span>
                    <span className="font-mono text-[12px] text-foreground">{row.value}</span>
                  </li>
                ))}
              </ul>
              <div className="border-t border-border px-4 py-3">
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Blocked and held decisions come from evaluated agent actions. A rising blocked line means passports or policies are catching more than they should.
                </p>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}