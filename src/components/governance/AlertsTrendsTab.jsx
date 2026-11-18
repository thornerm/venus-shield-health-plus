import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { deriveAlerts, violationTrend } from '@/lib/governanceAnalytics';

const SEV = {
  critical: 'bg-red-50 text-red-800 ring-red-200',
  high: 'bg-orange-50 text-orange-800 ring-orange-200',
  medium: 'bg-amber-50 text-amber-800 ring-amber-200',
  low: 'bg-muted text-muted-foreground ring-border',
};

export default function AlertsTrendsTab({ agents, records }) {
  const alerts = useMemo(() => deriveAlerts(records, agents), [records, agents]);
  const trend = useMemo(() => violationTrend(records), [records]);
  const counts = ['critical', 'high', 'medium', 'low'].map((s) => [s, alerts.filter((a) => a.severity === s).length]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {counts.map(([s, n]) => (
          <div key={s} className="rounded-lg border border-border bg-card p-4">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{s}</p>
            <p className="mt-1 text-2xl font-semibold">{n}</p>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-card p-5">
        <h3 className="mb-3 text-sm font-semibold">Violation trend, last 14 days</h3>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="blocked" name="Blocked" stackId="a" fill="hsl(var(--chart-2))" />
              <Bar dataKey="approval" name="Approval required" stackId="a" fill="hsl(var(--chart-3))" />
              <Bar dataKey="allowed" name="Allowed" stackId="a" fill="hsl(var(--chart-1))" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card">
        <h3 className="border-b border-border px-5 py-3 text-sm font-semibold">Alert queue ({alerts.length})</h3>
        {alerts.length === 0 && <p className="p-5 text-sm text-muted-foreground">No open alerts.</p>}
        {alerts.map((a) => (
          <div key={a.id} className="flex items-start gap-3 border-b border-border px-5 py-3 last:border-0">
            <span className={`mt-0.5 rounded-[3px] px-2 py-0.5 text-[11px] font-medium capitalize ring-1 ${SEV[a.severity]}`}>{a.severity}</span>
            <div className="min-w-0 text-[13px]">
              <p className="font-medium">{a.title} <span className="font-normal text-muted-foreground">· {a.agent}</span></p>
              <p className="text-muted-foreground">{a.kind}. {a.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}