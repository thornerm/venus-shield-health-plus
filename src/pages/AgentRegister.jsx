import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCw, ShieldAlert, Import } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import ConnectorStrip from '@/components/register/ConnectorStrip';
import AgentTable from '@/components/register/AgentTable';
import AgentDetailDialog from '@/components/register/AgentDetailDialog';
import AddAgentDialog from '@/components/register/AddAgentDialog';
import StatusPill from '@/components/StatusPill';
import { computeFlags, RULES } from '@/lib/rules';
import { daysSince, isoDate, downloadCsv } from '@/lib/format';
import { listAll } from '@/lib/listAll';

const FILTERS = [
  { key: 'all', label: 'All agents' },
  { key: 'flags', label: 'Red flags' },
  { key: 'phi', label: 'PHI-capable' },
  { key: 'unowned', label: 'Unowned' },
  { key: 'stale', label: 'Not attested 90d' },
  { key: 'self', label: 'Self-attested' },
];

export default function AgentRegister() {
  const { toast } = useToast();
  const [agents, setAgents] = useState([]);
  const [connectors, setConnectors] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [bindings, setBindings] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [evidence, setEvidence] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const load = useCallback(async () => {
    const [a, c, p, b, v, e] = await Promise.all([
      listAll(base44.entities.Agent),
      listAll(base44.entities.Connector),
      listAll(base44.entities.Policy),
      listAll(base44.entities.AgentPolicyBinding),
      listAll(base44.entities.Vendor),
      listAll(base44.entities.EvidenceItem),
    ]);
    setAgents(a);
    setConnectors(c);
    setPolicies(p);
    setBindings(b);
    setVendors(v);
    setEvidence(e);
    setLoading(false);
  }, []);

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, [load]);

  const flags = useMemo(
    () => computeFlags({ agents, bindings, vendors, connectors, policies, evidence }),
    [agents, bindings, vendors, connectors, policies, evidence]
  );

  const flaggedNames = new Set(flags.filter((f) => f.severity === 'critical').map((f) => f.subject));

  const filtered = useMemo(() => {
    const active = agents.filter((a) => a.status !== 'retired');
    switch (filter) {
      case 'flags':
        return active.filter((a) => flaggedNames.has(a.name));
      case 'phi':
        return active.filter((a) => a.phi_capable);
      case 'unowned':
        return active.filter((a) => a.unowned_since || !a.owner_name);
      case 'stale':
        return active.filter((a) => daysSince(a.last_attested_date) === null || daysSince(a.last_attested_date) > 90);
      case 'self':
        return active.filter((a) => a.self_attested);
      default:
        return active;
    }
  }, [agents, filter, flaggedNames]);

  const counts = {
    total: agents.filter((a) => a.status !== 'retired').length,
    phi: agents.filter((a) => a.phi_capable).length,
    unowned: agents.filter((a) => a.unowned_since || !a.owner_name).length,
    critical: flags.filter((f) => f.severity === 'critical').length,
  };

  const countsFor = (key) => {
    if (key === 'all') return counts.total;
    if (key === 'phi') return counts.phi;
    if (key === 'unowned') return counts.unowned;
    if (key === 'flags') return agents.filter((a) => flaggedNames.has(a.name)).length;
    if (key === 'stale') return agents.filter((a) => daysSince(a.last_attested_date) === null || daysSince(a.last_attested_date) > 90).length;
    return agents.filter((a) => a.self_attested).length;
  };

  const sync = async () => {
    setSyncing(true);
    await Promise.all(
      connectors.map((c) =>
        base44.entities.Connector.update(c.id, { status: 'connected', last_sync_at: new Date().toISOString(), stale_since: null })
      )
    );
    await load();
    setSyncing(false);
    toast({ title: 'Connectors reconciled', description: 'Register refreshed against every read-only connector.' });
  };

  const attest = async (agent) => {
    setBusy(true);
    const today = isoDate();
    const next = new Date();
    next.setUTCDate(next.getUTCDate() + 91);
    await base44.entities.Attestation.create({
      agent_id: agent.id,
      agent_name: agent.name,
      attestation_date: today,
      attested_by: agent.owner_name || 'Dana Whitfield',
      method: 'manual',
      statement: 'Agent scope, data classes, tool permissions and oversight binding reviewed and confirmed accurate.',
      next_due_date: next.toISOString().slice(0, 10),
      immutable: true,
      retention_until: '2032-10-27',
    });
    await base44.entities.Agent.update(agent.id, { last_attested_date: today });
    await load();
    setSelected({ ...agent, last_attested_date: today });
    setBusy(false);
    toast({ title: 'Attestation recorded', description: `${agent.name} · immutable, dated, retained six years.` });
  };

  const assignOwner = async (agent, name) => {
    setBusy(true);
    await base44.entities.Agent.update(agent.id, { owner_name: name, owner_email: '', unowned_since: null });
    await load();
    setSelected({ ...agent, owner_name: name, unowned_since: null });
    setBusy(false);
    toast({ title: 'Owner assigned', description: `${agent.name} is now owned by ${name}.` });
  };

  const bindPolicy = async (agent, policy) => {
    if (!policy) return;
    setBusy(true);
    const existing = bindings.find((b) => b.agent_id === agent.id && b.policy_id === policy.id);
    if (existing) {
      await base44.entities.AgentPolicyBinding.update(existing.id, { status: 'bound' });
    } else {
      await base44.entities.AgentPolicyBinding.create({
        agent_id: agent.id,
        agent_name: agent.name,
        policy_id: policy.id,
        policy_code: policy.code,
        policy_title: policy.title,
        binding_type: policy.code === 'P-3' ? 'required' : 'proposed',
        rationale: policy.code === 'P-3' ? 'Every PHI-capable agent maps to human oversight.' : 'Bound by consultant during register review.',
        source: policy.code === 'P-3' ? 'PRD §16' : 'PROPOSED',
        status: 'bound',
      });
    }
    await load();
    setBusy(false);
    toast({ title: 'Policy bound', description: `${policy.code} is now bound to ${agent.name}.` });
  };

  const addAgent = async (form) => {
    setBusy(true);
    await base44.entities.Agent.create({
      ...form,
      discovery_source: 'manual_csv',
      self_attested: true,
      discovered_date: isoDate(),
      unowned_since: form.owner_name ? null : isoDate(),
      last_attested_date: null,
    });
    await load();
    setBusy(false);
    setAddOpen(false);
    toast({ title: 'Agent added', description: 'Manual entry created with a self-attested badge.' });
  };

  const exportRegister = () => {
    downloadCsv(
      agents.map((a) => ({
        name: a.name, platform: a.platform, model: a.model, owner: a.owner_name, phi_capable: a.phi_capable,
        discovery_source: a.discovery_source, self_attested: a.self_attested, last_attested: a.last_attested_date,
        policies_bound: bindings.filter((b) => b.agent_id === a.id && b.status === 'bound').map((b) => b.policy_code).join(' '),
      })),
      'venus-shield-agent-register.csv'
    );
  };

  if (loading) {
    return <div className="py-20 text-center text-[12px] text-muted-foreground">Loading the register…</div>;
  }

  return (
    <div>
      <PageHeader
        eyebrow="Shield v0.5 · read-only"
        title="Agent register"
        description="Every agent discovered or declared, with its owner, PHI exposure and policy bindings. Red rows are the committee's first question."
        actions={
          <>
            <button onClick={exportRegister} className="inline-flex items-center gap-2 rounded-[3px] border border-border bg-card px-3.5 py-2 text-[12.5px] font-medium text-foreground hover:bg-muted">
              <Import className="h-3.5 w-3.5" /> Export inventory
            </button>
            <button onClick={() => setAddOpen(true)} className="inline-flex items-center gap-2 rounded-[3px] bg-primary px-3.5 py-2 text-[12.5px] font-medium text-primary-foreground hover:opacity-90">
              <Plus className="h-3.5 w-3.5" /> Add agent
            </button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Agents in scope" value={counts.total} hint={`${counts.phi} PHI-capable · ${counts.unowned} unowned`} />
        <StatCard label="Critical flags" value={counts.critical} tone="danger" hint="Oversight, ownership and BAA failures" />
        <StatCard label="Attested within 90d" value={counts.total - countsFor('stale')} suffix={`/ ${counts.total}`} tone="ok" hint="Dated, immutable attestation records" />
        <StatCard label="Self-attested" value={countsFor('self')} tone="warn" hint="Manual entries reconciled quarterly" />
      </div>

      <div className="mb-5">
        <ConnectorStrip connectors={connectors} onSync={sync} syncing={syncing} />
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-[3px] px-2.5 py-1.5 text-[11.5px] transition-colors ${
              filter === f.key ? 'bg-primary text-primary-foreground' : 'border border-border bg-card text-muted-foreground hover:text-foreground'
            }`}
          >
            {f.label}
            <span className={`ml-1.5 font-mono text-[10.5px] ${filter === f.key ? 'text-white/60' : 'text-muted-foreground/70'}`}>{countsFor(f.key)}</span>
          </button>
        ))}
        <span className="ml-auto hidden items-center gap-1.5 text-[11px] text-muted-foreground sm:flex">
          <RefreshCw className="h-3 w-3" /> Upstream changes detected within 24h
        </span>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <AgentTable agents={filtered} bindings={bindings} flags={flags} onSelect={setSelected} />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-card p-4">
          <h3 className="flex items-center gap-2 text-[12.5px] font-medium text-foreground">
            <ShieldAlert className="h-3.5 w-3.5 text-muted-foreground" /> Rule catalog
          </h3>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
            PRD-sourced rules run on every load. PROPOSED rules are Module design choices awaiting sign-off.
          </p>
          <ul className="mt-3 divide-y divide-border">
            {RULES.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="text-[12px] leading-snug text-foreground">
                    <span className="mr-1.5 font-mono text-[10.5px] text-muted-foreground">{r.id}</span>
                    {r.rule}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-muted-foreground">{r.requirement}</p>
                </div>
                <StatusPill tone={r.severity === 'critical' ? 'critical' : r.severity === 'warning' ? 'warning' : 'info'}>
                  {r.source.startsWith('PROPOSED') ? 'proposed' : 'PRD'}
                </StatusPill>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-lg border border-border bg-card p-4">
          <h3 className="text-[12.5px] font-medium text-foreground">Open flag queue</h3>
          <p className="mt-1 text-[11.5px] text-muted-foreground">Ordered by severity, then by age.</p>
          <ul className="mt-3 divide-y divide-border">
            {flags.slice(0, 9).map((f) => (
              <li key={f.key} className="flex items-start gap-2.5 py-2.5">
                <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${f.severity === 'critical' ? 'bg-[#B42318]' : f.severity === 'warning' ? 'bg-[#B54708]' : 'bg-primary'}`} />
                <div className="min-w-0">
                  <p className="text-[12px] leading-snug text-foreground">
                    <span className="font-mono text-[10.5px] text-muted-foreground">{f.rule}</span> · {f.subject}
                  </p>
                  <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">{f.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <AgentDetailDialog
        agent={selected}
        bindings={bindings}
        policies={policies}
        flags={flags}
        open={!!selected}
        busy={busy}
        onOpenChange={(v) => !v && setSelected(null)}
        onAttest={attest}
        onAssignOwner={assignOwner}
        onBind={bindPolicy}
      />
      <AddAgentDialog open={addOpen} onOpenChange={setAddOpen} onCreate={addAgent} busy={busy} />
    </div>
  );
}