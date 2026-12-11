import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ShieldCheck, Link2, UserRound, CalendarCheck } from 'lucide-react';
import StatusPill from '@/components/StatusPill';
import { fmtDate, daysSince } from '@/lib/format';
import { PLATFORM_LABEL, POLICY_STATUS_LABEL } from '@/lib/constants';

const input = 'w-full rounded-[3px] border border-border bg-white px-2.5 py-1.5 text-[12.5px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15';

export default function AgentDetailDialog({ agent, bindings, policies, flags, open, onOpenChange, onAttest, onAssignOwner, onBind, busy }) {
  const [owner, setOwner] = useState('');
  const [policyId, setPolicyId] = useState('');

  useEffect(() => {
    setOwner(agent?.owner_name || '');
    setPolicyId('');
  }, [agent]);

  if (!agent) return null;
  const agentBindings = bindings.filter((b) => b.agent_id === agent.id);
  const agentFlags = flags.filter((f) => f.subject === agent.name);
  const attestedDays = daysSince(agent.last_attested_date);
  // A gap binding can still be resolved, so it stays selectable.
  const unboundPolicies = policies.filter(
    (p) =>
      !agentBindings.some((b) => b.policy_id === p.id && b.status === 'bound') &&
      (agent.phi_capable || !p.applies_to.toLowerCase().includes('phi-capable'))
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-border p-0 sm:max-w-2xl">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="font-mono text-[14px] font-normal text-foreground">{agent.name}</DialogTitle>
          <DialogDescription className="text-[11.5px] text-muted-foreground">
            {PLATFORM_LABEL[agent.platform] || agent.platform} · {agent.model || 'model not recorded'} · discovered {fmtDate(agent.discovered_date)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 px-5 py-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['PHI-capable', agent.phi_capable ? 'Yes' : 'No'],
              ['Source', agent.self_attested ? 'Self-attested' : 'Connector'],
              ['Last attested', agent.last_attested_date ? `${attestedDays}d ago` : 'Never'],
              ['Bindings', `${agentBindings.filter((b) => b.status === 'bound').length} bound`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-[3px] border border-border px-2.5 py-2">
                <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">{label}</p>
                <p className="mt-0.5 text-[12.5px] text-foreground">{value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 text-[12px] sm:grid-cols-2">
            <div>
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Tools / actions</p>
              <p className="mt-0.5 leading-relaxed text-foreground">{agent.tools || 'Not recorded'}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Data sources</p>
              <p className="mt-0.5 leading-relaxed text-foreground">{agent.data_sources || 'Not recorded'}</p>
            </div>
          </div>

          {agentFlags.length > 0 && (
            <div className="rounded-[3px] border border-[hsl(var(--theme-border-border-1))] bg-[hsl(var(--theme-accent-background-1))] px-3 py-2.5">
              <p className="text-[11px] font-medium text-[hsl(var(--theme-destructive-foreground-text-1))]">Open flags</p>
              <ul className="mt-1 space-y-1">
                {agentFlags.map((f) => (
                  <li key={f.key} className="text-[11.5px] leading-snug text-[hsl(var(--theme-destructive-text-1))]">
                    <span className="font-mono">{f.rule}</span> · {f.detail}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <section>
            <h4 className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5" /> Policy bindings
            </h4>
            <ul className="mt-2 divide-y divide-border rounded-[3px] border border-border">
              {agentBindings.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-2 px-2.5 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-[12px] text-foreground">
                      <span className="font-mono text-[10.5px] text-muted-foreground">{b.policy_code}</span> {b.policy_title}
                    </p>
                    <p className="text-[10.5px] text-muted-foreground">{b.rationale}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <StatusPill tone={b.binding_type === 'required' ? 'accent' : 'neutral'}>{b.binding_type}</StatusPill>
                    <StatusPill tone={b.status === 'bound' ? 'ok' : 'critical'}>{b.status}</StatusPill>
                  </div>
                </li>
              ))}
              {!agentBindings.length && <li className="px-2.5 py-3 text-[12px] text-muted-foreground">No policy bound.</li>}
            </ul>
          </section>

          <section className="rounded-[3px] border border-border p-3">
            <h4 className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
              <Link2 className="h-3.5 w-3.5" /> Bind another policy
            </h4>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <select value={policyId} onChange={(e) => setPolicyId(e.target.value)} className={input}>
                <option value="">Select a policy…</option>
                {unboundPolicies.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} · {p.title} ({POLICY_STATUS_LABEL[p.status]})
                  </option>
                ))}
              </select>
              <button
                disabled={!policyId || busy}
                onClick={() => onBind(agent, policies.find((p) => p.id === policyId))}
                className="shrink-0 rounded-[3px] bg-primary px-3 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40"
              >
                Bind
              </button>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-[3px] border border-border p-3">
              <h4 className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                <UserRound className="h-3.5 w-3.5" /> Named owner
              </h4>
              <div className="mt-2 flex gap-2">
                <input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="Owner name" className={input} />
                <button
                  disabled={busy || !owner.trim() || owner === agent.owner_name}
                  onClick={() => onAssignOwner(agent, owner.trim())}
                  className="shrink-0 rounded-[3px] border border-border px-3 py-1.5 text-[12px] text-foreground disabled:opacity-40"
                >
                  Save
                </button>
              </div>
              <p className="mt-1.5 text-[10.5px] leading-snug text-muted-foreground">Unowned agents escalate to the COO after 7 days.</p>
            </div>
            <div className="rounded-[3px] border border-border p-3">
              <h4 className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                <CalendarCheck className="h-3.5 w-3.5" /> Re-attestation
              </h4>
              <button
                disabled={busy}
                onClick={() => onAttest(agent)}
                className="mt-2 w-full rounded-[3px] bg-primary px-3 py-2 text-[12px] font-medium text-white disabled:opacity-40"
              >
                Record attestation today
              </button>
              <p className="mt-1.5 text-[10.5px] leading-snug text-muted-foreground">Immutable, dated and retained six years. Due every 90 days.</p>
            </div>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}