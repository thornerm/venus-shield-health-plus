import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export default function BottleneckChart({ data }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ left: 24 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" allowDecimals={false} fontSize={11} />
          <YAxis type="category" dataKey="label" width={120} fontSize={11} />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="needs_evidence" name="Needs evidence" stackId="a" fill="hsl(var(--chart-3))" />
          <Bar dataKey="needs_input" name="Needs input" stackId="a" fill="hsl(var(--chart-2))" />
          <Bar dataKey="unmatched" name="Unmatched" stackId="a" fill="hsl(var(--chart-4))" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}