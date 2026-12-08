import { Link } from 'react-router-dom';
import { ArrowUpRight, Bot, ShieldAlert } from 'lucide-react';
import StatusPill from '@/components/StatusPill';
import { THREAT } from '@/lib/threatMap';

function Metric({ label, value, danger }) {
  return (
    <div className="rounded-[3px] border border-border bg-card px-2 py-1.5">
      <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">{label}</p>
      <p className={`mt-0.5 text-[13px] font-medium ${danger && value > 0 ? 'text-[#B42318]' : 'text-foreground'}`}>{value}</p>
    </div>
  );
}

export default function ThreatDetail({ system, node, nodeThreat }) {
  if (system) {
    const tone = THREAT[system.level];
    return (
      <div className="rounded-lg border border-border bg-card p-4">
        <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">System</p>
        <h2 className="mt-1 text-[14px] font-medium text-foreground">{system.name}</h2>
        <div className="mt-2 flex items-center gap-1.5">
          <StatusPill tone={system.level === 'critical' ? 'critical' : system.level === 'elevated' ? 'warning' : system.level === 'guarded' ? 'info' : 'ok'}>
            {tone.label}
          </StatusPill>
          <span className="font-mono text-[10.5px] text-muted-foreground">score {system.score}</span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-1.5">
          <Metric label="Blocked" value={system.blocked} danger />
          <Metric label="Pending" value={system.pending} danger />
          <Metric label="Approvals" value={system.approval} />
          <Metric label="Policy gaps" value={system.gaps} danger />
        </div>

        <p className="mt-3 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          <Bot className="h-3 w-3" /> Agents reaching here · {system.agents.length}
        </p>
        {system.agents.length === 0 ? (
          <p className="mt-1 text-[11px] text-muted-foreground">Only action records reference this system.</p>
        ) : (
          <ul className="mt-1 space-y-1">
            {system.agents.map((name) => (
              <li key={name} className="border-b border-dashed border-border pb-1 text-[11.5px] text-foreground">
                {name}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3 flex flex-wrap gap-3 border-t border-border pt-2">
          <Link to="/runtime-governance" className="inline-flex items-center gap-1 text-[10.5px] text-primary hover:underline">
            Action records <ArrowUpRight className="h-2.5 w-2.5" />
          </Link>
          <Link to="/register" className="inline-flex items-center gap-1 text-[10.5px] text-primary hover:underline">
            Agent passports <ArrowUpRight className="h-2.5 w-2.5" />
          </Link>
        </div>
      </div>
    );
  }

  if (node) {
    return (
      <div className="rounded-lg border border-border bg-card p-4">
        <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Graphify node</p>
        <h2 className="mt-1 break-words text-[13px] font-medium text-foreground">{node.label}</h2>
        {node.file && <p className="mt-0.5 break-all font-mono text-[10px] text-muted-foreground">{node.file}</p>}

        {nodeThreat ? (
          <>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <StatusPill tone={nodeThreat.level === 'critical' ? 'critical' : nodeThreat.level === 'elevated' ? 'warning' : nodeThreat.level === 'guarded' ? 'info' : 'ok'}>
                {THREAT[nodeThreat.level].label}
              </StatusPill>
              <span className="font-mono text-[10.5px] text-muted-foreground">score {nodeThreat.score}</span>
              <span className="text-[10.5px] text-muted-foreground">reached by {nodeThreat.agents.length} agent(s)</span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-1.5">
              <Metric label="Blocked" value={nodeThreat.blocked} danger />
              <Metric label="Pending" value={nodeThreat.pending} danger />
              <Metric label="Policy gaps" value={nodeThreat.gaps} danger />
              <Metric label="Full autonomy" value={nodeThreat.fullAutonomy} danger />
            </div>

            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              Matched to the governed system <span className="text-foreground">{nodeThreat.name}</span>
              {nodeThreat.approval > 0 ? ` · ${nodeThreat.approval} approval(s) required` : ''}
              {nodeThreat.exposedKeys > 0 ? ` · ${nodeThreat.exposedKeys} live runtime key(s)` : ''}
              {nodeThreat.maxBlast > 0 ? ` · blast radius up to ${nodeThreat.maxBlast}/5` : ''}.
            </p>
          </>
        ) : (
          <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
            <ShieldAlert className="mt-0.5 h-3 w-3 shrink-0" /> No governed agent reaches this node.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="text-[11.5px] leading-relaxed text-muted-foreground">
        Select a node to see the agents that reach it, the actions recorded there and the policy gaps behind its threat level.
      </p>
    </div>
  );
}