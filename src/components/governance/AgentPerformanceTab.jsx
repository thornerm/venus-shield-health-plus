import { agentPerformance } from '@/lib/governanceAnalytics';

export default function AgentPerformanceTab({ agents, records }) {
  const rows = agentPerformance(agents, records);
  const total = records.length;
  const blocked = records.filter((r) => r.decision === 'blocked').length;
  const held = records.filter((r) => r.decision === 'approval_required').length;
  const kpis = [
    ['Governed actions', total],
    ['Block rate', total ? `${Math.round((blocked / total) * 100)}%` : '0%'],
    ['Held for approval', held],
    ['Agents monitored', agents.length],
  ];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map(([l, v]) => (
          <div key={l} className="rounded-lg border border-border bg-card p-4">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{l}</p>
            <p className="mt-1 text-2xl font-semibold">{v}</p>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
            <tr>{['Agent', 'Autonomy', 'Actions', 'Allowed', 'Held', 'Blocked', 'Clean rate', 'Avg blast', 'Approved spend'].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-border last:border-0">
                <td className="px-3 py-2 font-medium">{r.name}</td>
                <td className="px-3 py-2 capitalize">{r.autonomy}</td>
                <td className="px-3 py-2">{r.total}</td>
                <td className="px-3 py-2">{r.allowed}</td>
                <td className="px-3 py-2">{r.approval}</td>
                <td className="px-3 py-2">{r.blocked}</td>
                <td className="px-3 py-2">{r.cleanRate == null ? 'n/a' : `${r.cleanRate}%`}</td>
                <td className="px-3 py-2">{r.avgBlast}</td>
                <td className="px-3 py-2">${r.spend.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}