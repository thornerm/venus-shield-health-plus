import { AlertTriangle, ArrowRight, Check } from 'lucide-react';
import StatusPill from '@/components/StatusPill';
import { fmtDay, daysSince } from '@/lib/format';
import { PLATFORM_LABEL } from '@/lib/constants';
import { hasBinding } from '@/lib/rules';

export default function AgentTable({ agents, bindings, flags, onSelect }) {
  const agentFlags = (id) => flags.filter((f) => f.subject === agents.find((a) => a.id === id)?.name);

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[880px]">
        <thead>
          <tr className="border-b border-border bg-muted text-left">
            <th className="px-4 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Agent</th>
            <th className="px-3 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Owner</th>
            <th className="px-3 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">PHI</th>
            <th className="px-3 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Oversight</th>
            <th className="px-3 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Policies</th>
            <th className="px-3 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Last attested</th>
            <th className="px-4 py-2 text-right text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground" />
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {agents.map((agent) => {
            const oversight = hasBinding(bindings, agent.id, 'P-3');
            const bound = bindings.filter((b) => b.agent_id === agent.id && b.status === 'bound').length;
            const gaps = bindings.filter((b) => b.agent_id === agent.id && b.status === 'gap').length;
            const attestedDays = daysSince(agent.last_attested_date);
            const staleAttestation = attestedDays === null || attestedDays > 90;
            const risky = agent.phi_capable && !oversight;
            const rowFlags = agentFlags(agent.id);
            const critical = rowFlags.some((f) => f.severity === 'critical');

            return (
              <tr
                key={agent.id}
                onClick={() => onSelect(agent)}
                className={`cursor-pointer transition-colors ${risky ? 'bg-[#FDF6F5] hover:bg-[#FBEDEB]' : 'hover:bg-muted'}`}
              >
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    {critical && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[hsl(var(--theme-destructive-background-1))]" />}
                    <span className="font-mono text-[12px] text-foreground">{agent.name}</span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">{PLATFORM_LABEL[agent.platform] || agent.platform}</span>
                    {agent.self_attested && <StatusPill tone="warning">self-attested</StatusPill>}
                    {agent.status === 'retired' && <StatusPill tone="neutral">retired</StatusPill>}
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  {agent.owner_name ? (
                    <span className="text-[12px] text-foreground">{agent.owner_name}</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11.5px] text-[hsl(var(--theme-destructive-text-1))]">
                      <AlertTriangle className="h-3 w-3" /> Unassigned
                    </span>
                  )}
                  {agent.unowned_since && (
                    <p className="mt-0.5 text-[10.5px] text-[#B42318]/80">{daysSince(agent.unowned_since)}d unowned</p>
                  )}
                </td>
                <td className="px-3 py-2.5">
                  {agent.phi_capable ? <StatusPill tone="warning">PHI</StatusPill> : <span className="text-[11.5px] text-muted-foreground">No</span>}
                </td>
                <td className="px-3 py-2.5">
                  {oversight ? (
                    <span className="inline-flex items-center gap-1 text-[11.5px] text-[hsl(var(--theme-primary-text-1))]"><Check className="h-3 w-3" /> Bound</span>
                  ) : agent.phi_capable ? (
                    <StatusPill tone="critical">No oversight policy</StatusPill>
                  ) : (
                    <span className="text-[11.5px] text-muted-foreground">n/a</span>
                  )}
                </td>
                <td className="px-3 py-2.5">
                  <span className="font-mono text-[11.5px] text-foreground">{bound}</span>
                  {gaps > 0 && <span className="ml-1 font-mono text-[11px] text-[hsl(var(--theme-destructive-text-1))]">· {gaps} gap</span>}
                </td>
                <td className="px-3 py-2.5">
                  <span className={`font-mono text-[11.5px] ${staleAttestation ? 'text-[#B42318]' : 'text-foreground'}`}>
                    {agent.last_attested_date ? fmtDay(agent.last_attested_date) : 'never'}
                  </span>
                  {attestedDays !== null && (
                    <p className={`text-[10.5px] ${staleAttestation ? 'text-[#B42318]/80' : 'text-muted-foreground'}`}>{attestedDays}d ago</p>
                  )}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <ArrowRight className="ml-auto h-3.5 w-3.5 text-muted-foreground" />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!agents.length && (
        <p className="px-4 py-10 text-center text-[12px] text-muted-foreground">No agents match this filter.</p>
      )}
    </div>
  );
}