const barTone = (score) => (score >= 80 ? 'bg-[#067647]' : score >= 50 ? 'bg-[#B54708]' : 'bg-[#B42318]');

const GROUPS = ['Governance', 'Evidence'];

function Ring({ score }) {
  const r = 54;
  const c = 2 * Math.PI * r;
  return (
    <svg width="136" height="136" viewBox="0 0 136 136" role="img" aria-label={`Composite risk readiness ${score} out of 100`}>
      <circle cx="68" cy="68" r={r} fill="none" strokeWidth="9" className="stroke-muted" />
      <circle
        cx="68"
        cy="68"
        r={r}
        fill="none"
        strokeWidth="9"
        strokeLinecap="round"
        className="stroke-primary"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - score / 100)}
        transform="rotate(-90 68 68)"
      />
      <text x="68" y="75" textAnchor="middle" className="fill-foreground font-mono text-[27px]">{score}</text>
    </svg>
  );
}

export default function RiskScorecardPanel({ overall, controls }) {
  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="flex items-baseline justify-between border-b border-border px-4 py-3">
        <h2 className="text-[13px] font-medium tracking-[-0.01em] text-foreground">Risk scorecard</h2>
        <span className="font-mono text-[10.5px] uppercase tracking-wider text-muted-foreground">{controls.length} controls</span>
      </div>
      <div className="grid gap-5 p-4 sm:grid-cols-[172px_1fr]">
        <div className="flex flex-col items-center text-center">
          <Ring score={overall} />
          <p className="mt-2 text-[12px] font-medium text-foreground">Composite risk readiness</p>
          <p className="mt-1 text-[10.5px] leading-relaxed text-muted-foreground">
            Average of governance and evidence controls, computed live from stored records.
          </p>
        </div>
        <div className="space-y-4">
          {GROUPS.map((group) => {
            const rows = controls.filter((c) => c.group === group);
            if (!rows.length) return null;
            return (
              <div key={group}>
                <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground">{group} controls</p>
                <div className="space-y-2.5">
                  {rows.map((c) => (
                    <div key={c.id}>
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-[12px] leading-snug text-foreground">{c.label}</span>
                        <span className="font-mono text-[11px] text-muted-foreground">{c.score}%</span>
                      </div>
                      <div className="mt-1 h-1 rounded-[1px] bg-muted">
                        <div className={`h-1 rounded-[1px] ${barTone(c.score)}`} style={{ width: `${c.score}%` }} />
                      </div>
                      {c.detail && <p className="mt-1 text-[10.5px] leading-snug text-muted-foreground">{c.detail}</p>}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}