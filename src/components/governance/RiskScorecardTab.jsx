import { computeScorecard } from '@/lib/governanceAnalytics';

const tone = (s) => (s >= 80 ? 'bg-emerald-600' : s >= 50 ? 'bg-amber-500' : 'bg-red-600');

function Ring({ score }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <svg width="132" height="132" viewBox="0 0 132 132">
      <circle cx="66" cy="66" r={r} fill="none" strokeWidth="10" className="stroke-muted" />
      <circle cx="66" cy="66" r={r} fill="none" strokeWidth="10" strokeLinecap="round" className="stroke-primary" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} transform="rotate(-90 66 66)" />
      <text x="66" y="72" textAnchor="middle" className="fill-foreground text-[26px] font-semibold">{score}</text>
    </svg>
  );
}

export default function RiskScorecardTab({ agents, policies, records }) {
  const { controls, overall } = computeScorecard(agents, policies, records);
  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <div className="flex flex-col items-center rounded-lg border border-border bg-card p-5 text-center">
        <Ring score={overall} />
        <p className="mt-3 text-sm font-semibold">AI risk readiness</p>
        <p className="mt-1 text-[12px] text-muted-foreground">Average of {controls.length} controls, computed live from passports, policies and approvals.</p>
      </div>
      <div className="space-y-3 rounded-lg border border-border bg-card p-5">
        {controls.map((c) => (
          <div key={c.id}>
            <div className="flex items-center justify-between text-[13px]">
              <span className="font-medium">{c.label}</span>
              <span className="tabular-nums text-muted-foreground">{c.score}%</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-muted"><div className={`h-1.5 rounded-full ${tone(c.score)}`} style={{ width: `${c.score}%` }} /></div>
            <p className="mt-1 text-[12px] text-muted-foreground">{c.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
}