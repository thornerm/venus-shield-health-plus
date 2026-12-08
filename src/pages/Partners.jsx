import { useCallback, useEffect, useState } from 'react';
import { Building2, Check, Eye, Lock, MessageSquare, Users, ArrowRightLeft } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import StatusPill from '@/components/StatusPill';
import { fmtDate, daysUntil, isoDate, addDays } from '@/lib/format';

const PAGE = 20;

const PLAN_LABEL = {
  deal_readiness_sprint: 'Deal-Readiness Sprint',
  retainer_starter: 'Retainer · Shield Starter',
  retainer_growth: 'Retainer · Shield Growth',
};

const PERMISSIONS = [
  { capability: 'View agent register, policies and evidence packs', partner: true, client: true },
  { capability: 'Comment on a question or policy version', partner: true, client: true },
  { capability: 'Edit or approve a client answer', partner: false, client: true },
  { capability: 'Bind a policy to an agent', partner: false, client: true },
  { capability: 'Sign a BAA or SOW', partner: false, client: true },
  { capability: 'Create or revoke a Trust Page link', partner: false, client: true },
  { capability: 'Switch into another client workspace', partner: true, client: false },
];

export default function Partners() {
  const { toast } = useToast();
  const [workspaces, setWorkspaces] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [stats, setStats] = useState({ clients: 0, agents: 0, flags: 0, due: 0 });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [page, byPlan, due] = await Promise.all([
      base44.entities.ClientWorkspace.list({ sort: '-created_date', limit: PAGE }),
      base44.entities.ClientWorkspace.aggregate({ query: {}, groupBy: 'plan', sum: ['agents_count', 'open_flags'] }),
      base44.entities.ClientWorkspace.count({ questionnaire_due: { $gte: isoDate(), $lte: addDays(7) } }),
    ]);
    const rows = byPlan.rows || [];
    const w = page.items || [];
    setWorkspaces(w);
    setCursor(page.next_cursor || null);
    setHasMore(Boolean(page.has_more));
    setStats({
      clients: rows.reduce((s, r) => s + (r.count || 0), 0),
      agents: rows.reduce((s, r) => s + (r.sum_agents_count || 0), 0),
      flags: rows.reduce((s, r) => s + (r.sum_open_flags || 0), 0),
      due: due || 0,
    });
    setActiveId((prev) => prev || w.find((x) => x.role === 'partner')?.id || w[0]?.id || null);
    setLoading(false);
  }, []);

  const loadMore = async () => {
    setLoadingMore(true);
    const page = await base44.entities.ClientWorkspace.list({ sort: '-created_date', limit: PAGE, cursor });
    setWorkspaces((prev) => [...prev, ...(page.items || [])]);
    setCursor(page.next_cursor || null);
    setHasMore(Boolean(page.has_more));
    setLoadingMore(false);
  };

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, [load]);

  const active = workspaces.find((w) => w.id === activeId);

  const switchTo = async (w) => {
    setActiveId(w.id);
    await base44.entities.ClientWorkspace.update(w.id, { last_visit: isoDate() });
    await load();
    toast({ title: 'Workspace scope changed', description: `Now viewing ${w.client_name} as Partner. No client answer is editable in this role.` });
  };

  if (loading) return <div className="py-20 text-center text-[12px] text-muted-foreground">Loading partner workspaces…</div>;

  return (
    <div>
      <PageHeader
        eyebrow="Partner console · Lisa Okafor"
        title="Partner workspaces"
        description="One login across client workspaces, with role separation enforced per tenant. Partners read and comment; they never edit a client's answers."
        actions={
          <span className="inline-flex items-center gap-2 rounded-[3px] border border-border bg-card px-3 py-2 text-[11.5px] text-muted-foreground">
            <Lock className="h-3.5 w-3.5" /> Tenant isolation active
          </span>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Client workspaces" value={stats.clients} hint="Contract range for a fractional CISO: 6–12" />
        <StatCard label="Agents in view" value={stats.agents} hint="Read-only across every granted workspace" />
        <StatCard label="Open flags" value={stats.flags} tone={stats.flags ? 'warn' : 'ok'} hint="Visible to the partner, owned by the client" />
        <StatCard label="Reviews due this week" value={stats.due} tone={stats.due ? 'danger' : 'ok'} hint="Questionnaire deadlines inside 7 days" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.15fr_1fr]">
        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="flex items-center gap-2 text-[13px] font-medium text-foreground">
              <Building2 className="h-3.5 w-3.5 text-muted-foreground" /> Client switcher
            </h2>
            <span className="text-[11px] text-muted-foreground">Access is per grant, not per email domain</span>
          </div>
          <ul className="divide-y divide-border">
            {workspaces.map((w) => {
              const due = w.questionnaire_due ? daysUntil(w.questionnaire_due) : null;
              const isActive = w.id === activeId;
              return (
                <li key={w.id} className={isActive ? 'bg-muted' : ''}>
                  <button onClick={() => switchTo(w)} className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-[12.5px] font-medium text-foreground">{w.client_name}</p>
                        {isActive && <StatusPill tone="accent">active</StatusPill>}
                        <StatusPill tone={w.role === 'owner' ? 'ok' : w.role === 'partner' ? 'info' : 'neutral'}>{w.role}</StatusPill>
                      </div>
                      <p className="mt-0.5 text-[10.5px] text-muted-foreground">{PLAN_LABEL[w.plan]} · {w.deal_stage}</p>
                      <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                        {w.agents_count} agents · {w.open_flags} open flags · last visit {fmtDate(w.last_visit)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      {due !== null && due >= 0 ? (
                        <StatusPill tone={due <= 5 ? 'critical' : 'warning'}>{due}d to review</StatusPill>
                      ) : (
                        <span className="text-[10.5px] text-muted-foreground">no live review</span>
                      )}
                      <p className="mt-1 text-[10px] text-muted-foreground">retainer to {fmtDate(w.retainer_ends)}</p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
          {hasMore && (
            <div className="border-t border-border px-4 py-2">
              <button onClick={loadMore} disabled={loadingMore} className="text-[11px] text-primary hover:underline disabled:opacity-50">
                {loadingMore ? 'Loading…' : 'Load more workspaces'}
              </button>
            </div>
          )}
        </section>

        <div className="space-y-4">
          {active && (
            <section className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Active scope</p>
                  <h2 className="mt-1 font-display text-[22px] leading-none text-foreground">{active.client_name}</h2>
                </div>
                <StatusPill tone={active.role === 'partner' ? 'info' : 'ok'}>{active.role}</StatusPill>
              </div>
              <dl className="mt-3 space-y-1.5 text-[11.5px]">
                {[
                  ['Plan', PLAN_LABEL[active.plan]],
                  ['Deal stage', active.deal_stage],
                  ['Agents in register', active.agents_count],
                  ['Open flags', active.open_flags],
                  ['Questionnaire due', active.questionnaire_due ? fmtDate(active.questionnaire_due) : 'none'],
                  ['Retainer ends', fmtDate(active.retainer_ends)],
                  ['Referral', active.referral],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 border-b border-dashed border-border pb-1.5">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="text-right text-foreground">{v}</dd>
                  </div>
                ))}
              </dl>
              <button
                onClick={() => switchTo(active)}
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-[3px] border border-border px-3 py-1.5 text-[11.5px] text-foreground hover:bg-muted"
              >
                <ArrowRightLeft className="h-3 w-3" /> Re-enter workspace
              </button>
            </section>
          )}

          <section className="rounded-lg border border-border bg-card p-4">
            <h2 className="flex items-center gap-2 text-[12.5px] font-medium text-foreground">
              <Users className="h-3.5 w-3.5 text-muted-foreground" /> Role separation
            </h2>
            <ul className="mt-2 divide-y divide-border">
              {PERMISSIONS.map((p) => (
                <li key={p.capability} className="flex items-start justify-between gap-2 py-1.5">
                  <span className="text-[11px] leading-snug text-muted-foreground">{p.capability}</span>
                  <span className="flex shrink-0 gap-2">
                    <span className={`inline-flex items-center gap-0.5 text-[10px] ${p.partner ? 'text-[#067647]' : 'text-muted-foreground/50'}`}>
                      {p.partner ? <Check className="h-3 w-3" /> : <span className="text-[10px]">—</span>} partner
                    </span>
                    <span className={`inline-flex items-center gap-0.5 text-[10px] ${p.client ? 'text-[#067647]' : 'text-muted-foreground/50'}`}>
                      {p.client ? <Check className="h-3 w-3" /> : <span className="text-[10px]">—</span>} client
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="rounded-lg border border-border bg-card p-4">
          <h3 className="flex items-center gap-2 text-[12.5px] font-medium text-foreground">
            <Eye className="h-3.5 w-3.5 text-muted-foreground" /> What the partner sees
          </h3>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
            Register posture, policy coverage, pack readiness and review deadlines for granted workspaces. Flags are visible so the
            partner can advise; they are owned and resolved by the client.
          </p>
        </section>
        <section className="rounded-lg border border-border bg-card p-4">
          <h3 className="flex items-center gap-2 text-[12.5px] font-medium text-foreground">
            <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" /> Comments, not edits
          </h3>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
            A partner comment is advice on the record. Approving an answer, binding a policy or signing a BAA requires a client Owner
            session; the API rejects the partner token rather than hiding the control.
          </p>
        </section>
        <section className="rounded-lg border border-border bg-card p-4">
          <h3 className="text-[12.5px] font-medium text-foreground">Referral economics</h3>
          <dl className="mt-2 space-y-1.5 text-[11.5px]">
            <div className="flex justify-between border-b border-dashed border-border pb-1.5"><dt className="text-muted-foreground">Year-1 services</dt><dd className="text-foreground">15% referral</dd></div>
            <div className="flex justify-between border-b border-dashed border-border pb-1.5"><dt className="text-muted-foreground">White-label Shield</dt><dd className="text-foreground">30% off</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Workspaces</dt><dd className="text-foreground">6–12 clients</dd></div>
          </dl>
          <p className="mt-2 text-[10.5px] leading-relaxed text-muted-foreground">
            Referral terms per PRD §11. Pricing shown is for partner context only; invoicing is not handled in the Module.
          </p>
        </section>
      </div>

      <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-border bg-card px-4 py-3">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <p className="text-[11.5px] leading-relaxed text-muted-foreground">
          Tenant isolation: every record carries a workspace identifier, row-level rules bind membership, and encryption keys are
          per tenant. A partner session cannot enumerate a workspace it was not granted, even by guessing an identifier.
        </p>
      </div>
    </div>
  );
}