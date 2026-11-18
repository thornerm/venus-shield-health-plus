import VerdictBadge from './VerdictBadge';

export default function PassportsPolicies({ agents, policies }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-lg border border-border bg-card p-5">
        <h3 className="mb-3 text-sm font-semibold">Agent passports</h3>
        <div className="space-y-3">
          {agents.map((a) => (
            <div key={a.id} className="rounded-md border border-border p-3 text-[13px]">
              <div className="flex items-center justify-between">
                <span className="font-medium">{a.name} <span className="font-mono text-[11px] text-muted-foreground">{a.agent_id}</span></span>
                <span className="rounded-[3px] bg-muted px-2 py-0.5 text-[11px] capitalize">{a.autonomy_level}</span>
              </div>
              <p className="mt-1 text-muted-foreground">{a.purpose}</p>
              <p className="mt-1 text-[12px]">Systems: {(a.systems || []).join(', ') || 'none'} · Limit ${Number(a.financial_limit_usd || 0).toLocaleString()} ({String(a.financial_limit_mode).replace('_', ' ')})</p>
              <p className="text-[12px] text-muted-foreground">Prohibited: {(a.prohibited_actions || []).join(', ') || 'none'} · Owner {a.owner_name}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="rounded-lg border border-border bg-card p-5">
        <h3 className="mb-3 text-sm font-semibold">Governance policies</h3>
        <div className="space-y-3">
          {policies.map((p) => (
            <div key={p.id} className="rounded-md border border-border p-3 text-[13px]">
              <div className="flex items-center justify-between">
                <span className="font-medium">{p.name} <span className="text-[11px] text-muted-foreground">priority {p.priority}</span></span>
                <VerdictBadge value={p.required_decision} />
              </div>
              <p className="mt-1 text-muted-foreground">{p.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}