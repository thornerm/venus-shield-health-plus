import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export default function GovernanceTrend({ days }) {
  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <h3 className="text-sm font-semibold">Violation trends</h3>
      <p className="mt-1 text-xs text-muted-foreground">Governance decisions over the last 14 days, grouped by UTC date.</p>
      <div className="mt-4 h-52">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={days}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="day" tick={{ fontSize: 10 }} minTickGap={18} />
            <YAxis allowDecimals={false} tick={{ fontSize: 10 }} width={30} />
            <Tooltip /><Legend />
            <Bar dataKey="blocked" name="Blocked" stackId="a" fill="hsl(var(--chart-2))" />
            <Bar dataKey="approval_required" name="Approval required" stackId="a" fill="hsl(var(--chart-3))" />
            <Bar dataKey="allow" name="Allowed" stackId="a" fill="hsl(var(--chart-1))" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}