import { useCallback, useEffect, useMemo, useState } from 'react';
import { Network, Radar } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import ThreatCanvas from '@/components/threat/ThreatCanvas';
import ThreatDetail from '@/components/threat/ThreatDetail';
import GraphifyPanel from '@/components/threat/GraphifyPanel';
import ThreatLegend from '@/components/threat/ThreatLegend';
import RemediationPanel from '@/components/threat/RemediationPanel';
import { buildThreatModel, matchSystemsToGraph } from '@/lib/threatMap';
import { listAll } from '@/lib/listAll';

const TABS = [
  { key: 'network', label: 'Agent network', icon: Radar },
  { key: 'graph', label: 'Graphify topology', icon: Network },
];

export default function ThreatMap() {
  const [agents, setAgents] = useState([]);
  const [actions, setActions] = useState([]);
  const [bindings, setBindings] = useState([]);
  const [keys, setKeys] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [snapshot, setSnapshot] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [evidence, setEvidence] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState('network');
  const [selection, setSelection] = useState(null);

  const load = useCallback(async () => {
    const [agentRows, actionRows, bindingRows, keyRows, snapshots, policyRows] = await Promise.all([
      base44.entities.ShieldAgent.list(),
      base44.entities.ActionRecord.list(),
      base44.entities.AgentPolicyBinding.list(),
      // Runtime keys are admin-only; a non-admin simply sees the map without that signal.
      base44.entities.AgentApiKey.list().catch(() => []),
      base44.entities.GraphifySnapshot.filter({}, { sort: '-imported_at', limit: 1 }).then((page) => page.items),
      base44.entities.Policy.list(),
    ]);
    setAgents(agentRows);
    setActions(actionRows);
    setBindings(bindingRows);
    setKeys(keyRows);
    setSnapshot(snapshots[0] || null);
    setPolicies(policyRows);
    setLoaded(true);
  }, []);

  useEffect(() => {
    load().catch(() => setLoaded(true));
  }, [load]);

  const loadRemediation = useCallback(async () => {
    const [taskRows, evidenceRows] = await Promise.all([
      listAll(base44.entities.RenewalTask),
      listAll(base44.entities.EvidenceItem),
    ]);
    setTasks(taskRows);
    setEvidence(evidenceRows);
  }, []);

  useEffect(() => {
    loadRemediation().catch(() => {});
  }, [loadRemediation]);

  const model = useMemo(() => buildThreatModel({ agents, actions, bindings, keys }), [agents, actions, bindings, keys]);

  const graph = useMemo(
    () => (snapshot ? { nodes: snapshot.nodes || [], links: snapshot.links || [] } : null),
    [snapshot]
  );

  const matching = useMemo(
    () => (graph ? matchSystemsToGraph(model.systems, graph.nodes) : { matched: new Map(), unmatched: [] }),
    [graph, model]
  );

  const threatByNode = useMemo(() => {
    const map = new Map();
    model.systems.forEach((system) => {
      const nodeId = matching.matched.get(system.id);
      if (nodeId) map.set(nodeId, system);
    });
    return map;
  }, [model, matching]);

  const selectedSystem = selection?.kind === 'system' ? model.systems.find((s) => s.id === selection.id) : null;
  const selectedNode = selection?.kind === 'node' ? graph?.nodes.find((n) => n.id === selection.id) : null;

  const remediationTarget = selectedSystem || (selectedNode ? threatByNode.get(selectedNode.id) || null : null);

  // Policies bound to the agents reaching this node first, then the rest of the policy library:
  // a remediation can close any policy, so the picker is never left with nothing to choose.
  const policyOptions = useMemo(() => {
    const names = new Set(remediationTarget?.agents || []);
    const linked = [];
    const linkedIds = new Set();
    const linkedCodes = new Set();
    bindings.forEach((binding) => {
      if (!names.has(binding.agent_name)) return;
      const key = binding.policy_id || binding.policy_code || binding.id;
      if (linkedIds.has(key)) return;
      linkedIds.add(key);
      if (binding.policy_code) linkedCodes.add(binding.policy_code);
      linked.push({
        id: key,
        policy_id: binding.policy_id || '',
        code: binding.policy_code || '',
        title: binding.policy_title || binding.policy_code || 'Policy',
        status: binding.status,
      });
    });
    linked.sort((a, b) => (a.status === 'gap' ? -1 : 0) - (b.status === 'gap' ? -1 : 0));
    const rest = policies
      .filter((policy) => !linkedIds.has(policy.id) && !linkedCodes.has(policy.code))
      .map((policy) => ({
        id: policy.id,
        policy_id: policy.id,
        code: policy.code || '',
        title: policy.title || 'Policy',
        status: policy.status,
      }));
    return [...linked, ...rest];
  }, [bindings, policies, remediationTarget]);

  // Evidence for the agents reaching this node first, then the rest of the inventory.
  const evidenceOptions = useMemo(() => {
    const names = new Set(remediationTarget?.agents || []);
    const forAgents = evidence.filter((item) => item.agent_name && names.has(item.agent_name));
    const listed = new Set(forAgents.map((item) => item.id));
    return [...forAgents, ...evidence.filter((item) => !listed.has(item.id))];
  }, [evidence, remediationTarget]);

  const activeTask = useMemo(() => {
    if (!remediationTarget) return null;
    const forSystem = tasks.filter(
      (task) => task.system_name === remediationTarget.name || task.threat_node_id === remediationTarget.id
    );
    return forSystem.find((task) => task.status !== 'done') || forSystem[0] || null;
  }, [tasks, remediationTarget]);

  if (!loaded) {
    return <div className="py-20 text-center text-[12px] text-muted-foreground">Mapping the agent network…</div>;
  }

  return (
    <div>
      <PageHeader
        eyebrow="Runtime exposure · where agents can act"
        title="Agentic threat map"
        description="Every system a governed agent can reach, coloured by the risk recorded there: blocked actions, approvals still pending, policy gaps, full autonomy and blast radius. Import a Graphify code graph to see the same threat levels on the network your agents actually run against."
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Systems in reach" value={model.totals.systems} tone="neutral" hint="Distinct systems across active agent passports" />
        <StatCard label="Critical systems" value={model.totals.critical} tone={model.totals.critical ? 'danger' : 'neutral'} hint="Blocked or pending actions, gaps, full autonomy" />
        <StatCard label="Elevated" value={model.totals.elevated} tone={model.totals.elevated ? 'warn' : 'neutral'} hint="Partial exposure worth a review" />
        <StatCard label="Active agents" value={model.totals.agents} tone="neutral" hint={`${model.totals.blocked} blocked · ${model.totals.pending} pending approval`} />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex rounded-[3px] border border-border bg-card p-0.5">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => {
                setTab(key);
                setSelection(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-1.5 text-[11.5px] ${
                tab === key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>
        <div className="ml-auto">
          <ThreatLegend />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_300px]">
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          {tab === 'network' ? (
            model.systems.length === 0 ? (
              <div className="px-4 py-16 text-center">
                <p className="text-[12.5px] text-foreground">No agent passports with systems yet.</p>
                <p className="mt-1 text-[11.5px] text-muted-foreground">
                  Register an agent with its authorized systems and the network builds itself.
                </p>
              </div>
            ) : (
              <ThreatCanvas
                mode="network"
                systems={model.systems}
                selected={selection}
                onSelect={setSelection}
              />
            )
          ) : !graph ? (
            <div className="px-4 py-16 text-center">
              <p className="text-[12.5px] text-foreground">No Graphify graph imported yet.</p>
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                Import the graph.json from your Graphify run to use it as the network.
              </p>
            </div>
          ) : (
            <ThreatCanvas
              mode="graph"
              graph={graph}
              threatByNode={threatByNode}
              selected={selection}
              onSelect={setSelection}
            />
          )}
        </div>

        <div className="space-y-4">
          <ThreatDetail system={selectedSystem} node={selectedNode} nodeThreat={selectedNode ? threatByNode.get(selectedNode.id) : null} />

          {remediationTarget && (
            <RemediationPanel
              system={remediationTarget}
              task={activeTask}
              policies={policyOptions}
              evidence={evidenceOptions}
              onChanged={loadRemediation}
            />
          )}

          {tab === 'graph' && graph && (
            <div className="rounded-lg border border-border bg-card p-4">
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Reachability</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                {matching.matched.size} of {model.systems.length} governed systems matched a node in this graph.
              </p>
              {matching.unmatched.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {matching.unmatched.map((system) => (
                    <li key={system.id} className="flex items-center justify-between gap-2 border-b border-dashed border-border pb-1">
                      <span className="min-w-0 truncate text-[11px] text-foreground">{system.name}</span>
                      <span className="font-mono text-[10px] text-muted-foreground">not in graph</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <GraphifyPanel snapshot={snapshot} onImported={setSnapshot} onCleared={() => setSnapshot(null)} />
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-border bg-card px-4 py-3">
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Threat levels are derived from this workspace's own records: agent passports, action decisions, policy bindings and runtime
          keys. Graphify supplies the code graph; it is imported as its <span className="font-mono text-[10.5px]">graph.json</span>{' '}
          export, since its hosted server authenticates coding agents over OAuth rather than through an API key.
        </p>
      </div>
    </div>
  );
}