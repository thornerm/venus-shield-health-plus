import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, ClipboardList, ShieldAlert } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import { useAuth } from '@/lib/AuthContext';
import StatCard from '@/components/StatCard';
import RedFlagQueue from '@/components/dashboard/RedFlagQueue';
import DealDeadlines from '@/components/dashboard/DealDeadlines';
import ReviewWindowCard from '@/components/dashboard/ReviewWindowCard';
import PolicyCoverageCard from '@/components/dashboard/PolicyCoverageCard';
import GovernanceOverview from '@/components/dashboard/GovernanceOverview';
import { computeFlags } from '@/lib/rules';
import { buildPackRows, summarizePack } from '@/lib/packs';
import { daysUntil } from '@/lib/format';
import { listAll } from '@/lib/listAll';

export default function Dashboard() {
  const isAdmin = useAuth().user?.role === 'admin';
  const [data, setData] = useState({
    agents: [], connectors: [], policies: [], bindings: [], vendors: [], evidence: [],
    questionnaires: [], items: [], packs: [], shares: [], regulatory: [], sprints: [], intakes: [],
  });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [agents, connectors, policies, bindings, vendors, evidence, questionnaires, items, packs, shares, regulatory, sprints, intakes] =
      await Promise.all([
        listAll(base44.entities.Agent),
        listAll(base44.entities.Connector),
        listAll(base44.entities.Policy),
        listAll(base44.entities.AgentPolicyBinding),
        listAll(base44.entities.Vendor),
        listAll(base44.entities.EvidenceItem),
        listAll(base44.entities.Questionnaire),
        listAll(base44.entities.QuestionItem),
        listAll(base44.entities.EvidencePack),
        listAll(base44.entities.TrustPageShare),
        listAll(base44.entities.RegulatoryItem),
        listAll(base44.entities.SprintMetric),
        listAll(base44.entities.DealIntake),
      ]);
    setData({ agents, connectors, policies, bindings, vendors, evidence, questionnaires, items, packs, shares, regulatory, sprints, intakes });
    setLoading(false);
  }, []);

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, [load]);

  const flags = useMemo(() => computeFlags(data), [data]);
  const critical = flags.filter((f) => f.severity === 'critical');
  const oversightGaps = flags.filter((f) => f.rule === 'R-01');
  const activeAgents = data.agents.filter((a) => a.status !== 'retired');
  const phiAgents = activeAgents.filter((a) => a.phi_capable).length;
  const unowned = activeAgents.filter((a) => a.unowned_since || !a.owner_name).length;
  const selfAttested = activeAgents.filter((a) => a.self_attested).length;

  const packSummary = useMemo(
    () => summarizePack(buildPackRows({ agents: data.agents, bindings: data.bindings, policies: data.policies, evidence: data.evidence })),
    [data]
  );

  const liveQuestionnaire = useMemo(
    () =>
      data.questionnaires
        .filter((q) => q.status === 'in_progress' || q.status === 'intake')
        .sort((a, b) => new Date(a.due_date || 0) - new Date(b.due_date || 0))[0],
    [data.questionnaires]
  );

  const currentPack = data.packs.find((p) => p.status === 'current') || data.packs[0];
  const activeShare = data.shares.find((s) => s.status === 'active');
  const latestSprint = data.sprints.filter((s) => s.business_days_to_pack).sort((a, b) => new Date(b.kickoff_date) - new Date(a.kickoff_date))[0];
  const liveSprint = data.sprints.find((s) => !s.business_days_to_pack) || latestSprint;

  const decided = data.sprints.filter((s) => ['approved', 'follow_up', 'rejected'].includes(s.outcome));
  const approved = decided.filter((s) => s.outcome === 'approved');
  const unblockedPct = decided.length ? Math.round((approved.length / decided.length) * 100) : 0;

  const watch = data.regulatory
    .filter((r) => r.baseline_changed || r.current_status.toLowerCase().includes('proposed') || r.jurisdiction === 'TX')
    .slice(0, 4);

  if (loading) return <div className="py-24 text-center text-[12px] text-muted-foreground">Loading the workspace…</div>;

  const dueDays = liveQuestionnaire?.due_date ? daysUntil(liveQuestionnaire.due_date) : null;

  return (
    <div>
      <PageHeader
        eyebrow="Meridian Health AI · Deal-Readiness Sprint"
        title="Governance posture, before the committee meets"
        description="Read-only register, policy bindings and evidence readiness for the live hospital review. Flags are ordered by review risk, not by agent count."
        actions={
          <>
            <Link
              to={liveQuestionnaire ? `/questionnaires/${liveQuestionnaire.id}` : '/questionnaires'}
              className="inline-flex items-center gap-2 rounded-[3px] bg-primary px-3.5 py-2 text-[12.5px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              <ClipboardList className="h-3.5 w-3.5" /> Open live questionnaire
            </Link>
            {isAdmin && (
              <Link to="/compliance" className="inline-flex items-center gap-2 rounded-[3px] border border-border bg-card px-3.5 py-2 text-[12.5px] font-medium text-foreground transition-colors hover:bg-muted">
                Compliance dashboard
              </Link>
            )}
            <Link
              to="/evidence"
              className="inline-flex items-center gap-2 rounded-[3px] border border-border bg-card px-3.5 py-2 text-[12.5px] font-medium text-foreground transition-colors hover:bg-muted"
            >
              Generate evidence pack
            </Link>
          </>
        }
      />

      <GovernanceOverview />

      {oversightGaps.length > 0 ? (
        <div className="mb-6 flex flex-col gap-3 rounded-lg border border-[hsl(var(--theme-border-border-1))] bg-[hsl(var(--theme-accent-background-1))] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--theme-destructive-text-1))]" strokeWidth={1.9} />
            <div>
              <p className="text-[13px] font-medium text-[hsl(var(--theme-destructive-foreground-text-1))]">
                {oversightGaps.length} PHI-capable agent{oversightGaps.length === 1 ? '' : 's'} have no human-oversight policy bound
              </p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-[#B42318]/85">
                This is the committee's first question. Bind policy P-3 or attach an oversight attestation before the pack regenerates.
              </p>
            </div>
          </div>
          <Link
            to="/register"
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-[3px] bg-[hsl(var(--theme-destructive-background-1))] px-3 py-1.5 text-[12px] font-medium text-white transition-opacity hover:opacity-90 sm:self-auto"
          >
            Resolve flags <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      ) : phiAgents === 0 ? (
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-border bg-card px-4 py-3">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <div>
            <p className="text-[12.5px] text-foreground">
              No PHI-capable agents registered yet, so no oversight policies are required.
            </p>
            <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">
              Oversight coverage is unchecked, not confirmed. It is evaluated once an agent is added with the PHI-capable
              flag.
            </p>
          </div>
        </div>
      ) : (
        <div className="mb-6 flex items-center gap-3 rounded-lg border border-[hsl(var(--theme-border-border-3))] bg-[hsl(var(--theme-accent-background-2))] px-4 py-3">
          <ShieldAlert className="h-4 w-4 text-[hsl(var(--theme-primary-text-1))]" />
          <p className="text-[12.5px] text-[hsl(var(--theme-primary-foreground-text-1))]">
            {phiAgents} PHI-capable agent{phiAgents === 1 ? '' : 's'} registered, each with a bound human-oversight policy.
          </p>
        </div>
      )}

      <DealDeadlines intakes={data.intakes} />

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Red flags" value={flags.length} tone={critical.length ? 'danger' : 'ok'} hint={`${critical.length} critical · ${flags.length - critical.length} warning`} />
        <StatCard label="Agents discovered" value={activeAgents.length} hint={`${selfAttested} self-attested · ${unowned} unowned`} />
        <StatCard label="Pack readiness" value={packSummary.coverage} suffix="%" tone={packSummary.coverage >= 85 ? 'ok' : 'warn'} hint={`${packSummary.gaps} requirement row(s) missing evidence`} />
        <StatCard label="Sprints unblocked" value={unblockedPct} suffix="%" tone={unblockedPct >= 60 ? 'ok' : 'warn'} hint={`${approved.length} of ${decided.length} decided · 60% target`} />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RedFlagQueue
            flags={flags}
            emptyMessage={
              activeAgents.length === 0
                ? 'No agents registered yet, so nothing has been checked. Flags appear once an agent is added.'
                : `No open flags: rules R-01 to R-12 found no gaps across ${activeAgents.length} registered agent${activeAgents.length === 1 ? '' : 's'}.`
            }
          />
        </div>
        <ReviewWindowCard questionnaire={liveQuestionnaire} pack={currentPack} share={activeShare} sprint={liveSprint} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <PolicyCoverageCard policies={data.policies} bindings={data.bindings} />
        </div>
        <section className="rounded-lg border border-border bg-card">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-[13px] font-medium tracking-[-0.01em] text-foreground">Regulatory watch</h2>
          </div>
          <ul className="divide-y divide-border">
            {watch.map((r) => (
              <li key={r.id} className="flex gap-3 px-4 py-3">
                <span className="mt-0.5 flex h-5 min-w-[30px] items-center justify-center rounded-[2px] bg-muted font-mono text-[10px] text-muted-foreground">
                  {r.jurisdiction}
                </span>
                <div className="min-w-0">
                  <p className="text-[12px] leading-snug text-foreground">{r.regulation}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{r.effective_date}</p>
                </div>
              </li>
            ))}
          </ul>
          <Link
            to="/regulatory"
            className="flex items-center justify-between border-t border-border px-4 py-2.5 text-[11.5px] text-muted-foreground transition-colors hover:text-foreground"
          >
            View crosswalk verification <ArrowRight className="h-3 w-3" />
          </Link>
        </section>
      </div>

      <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-dashed border-border bg-card/60 px-4 py-3">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <p className="text-[11.5px] leading-relaxed text-muted-foreground">
          Shield stores agent metadata, never PHI. Outputs are compliance documentation, not legal advice. No runtime enforcement:
          agents are never placed in the production request path.
          {dueDays !== null && dueDays >= 0 && ` The live review window closes in ${dueDays} day(s).`}
        </p>
      </div>
    </div>
  );
}