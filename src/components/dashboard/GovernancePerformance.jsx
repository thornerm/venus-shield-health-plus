export default function GovernancePerformance({ agents }) {
  return (
    <section className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="p-5"><h3 className="text-sm font-semibold">Agent performance</h3><p className="mt-1 text-xs text-muted-foreground">All recorded governance decisions by agent. Agents with no recorded actions are not listed.</p></div>
      {agents.length ? <div className="overflow-x-auto"><table className="w-full text-left text-xs">
        <thead className="border-y border-border text-muted-foreground"><tr>{['Agent', 'Actions', 'Allowed', 'Held', 'Blocked', 'Clean rate'].map(h => <th key={h} className="whitespace-nowrap px-5 py-2 font-medium">{h}</th>)}</tr></thead>
        <tbody>{agents.map(a => <tr key={a.id} className="border-b border-border last:border-0"><td className="px-5 py-3 font-medium">{a.name}</td><td className="px-5 py-3">{a.total}</td><td className="px-5 py-3">{a.allowed}</td><td className="px-5 py-3">{a.held}</td><td className="px-5 py-3">{a.blocked}</td><td className="px-5 py-3">{Math.round(a.allowed * 100 / a.total)}%</td></tr>)}</tbody>
      </table></div> : <p className="px-5 pb-5 text-sm text-muted-foreground">No governance decisions recorded yet.</p>}
    </section>
  );
}