export default function GovernanceScorecard({ data }) {
  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-sm font-semibold">Risk scorecard</h3>
        <span className="text-2xl font-semibold text-primary">{data.total ? `${data.overall}%` : 'N/A'}</span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Readiness across seven governance controls for active agent passports.</p>
      {data.total ? <div className="mt-4 space-y-2">{data.controls.map(([name, score]) => <div key={name} className="flex justify-between gap-3 text-xs"><span>{name}</span><span className="text-muted-foreground">{score}%</span></div>)}</div> : <p className="mt-4 text-sm text-muted-foreground">No active agent passports yet.</p>}
    </section>
  );
}