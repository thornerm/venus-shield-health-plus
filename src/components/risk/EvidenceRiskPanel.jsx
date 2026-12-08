import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const ROWS = [
  { key: 'current', label: 'Current, inside validity window', bar: 'bg-[#067647]' },
  { key: 'expiring', label: 'Expiring within 30 days', bar: 'bg-[#B54708]' },
  { key: 'needsRefresh', label: 'Needs refresh or rejected', bar: 'bg-[#B54708]' },
  { key: 'expired', label: 'Expired', bar: 'bg-[#B42318]' },
  { key: 'missing', label: 'Missing', bar: 'bg-[#B42318]' },
];

export default function EvidenceRiskPanel({ data }) {
  if (!data) return null;
  const scale = Math.max(data.total, 1);
  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="flex items-baseline justify-between border-b border-border px-4 py-3">
        <h2 className="text-[13px] font-medium tracking-[-0.01em] text-foreground">Evidence health</h2>
        <span className="font-mono text-[10.5px] uppercase tracking-wider text-muted-foreground">{data.total} items</span>
      </div>
      <div className="space-y-3 p-4">
        {ROWS.map((row) => {
          const value = data[row.key] || 0;
          return (
            <div key={row.key}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[11.5px] leading-snug text-foreground">{row.label}</span>
                <span className="font-mono text-[11px] text-muted-foreground">{value}</span>
              </div>
              <div className="mt-1 h-1 rounded-[1px] bg-muted">
                <div className={`h-1 rounded-[1px] ${row.bar}`} style={{ width: `${Math.round((value / scale) * 100)}%` }} />
              </div>
            </div>
          );
        })}
        <div className="border-t border-border pt-3">
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {data.bound} of {data.bindings} policy bindings are bound
            {data.gap ? ` · ${data.gap} gap${data.gap === 1 ? '' : 's'} still open` : ' · no open gaps'}
            {data.waived ? ` · ${data.waived} waived` : ''}
          </p>
        </div>
      </div>
      <Link
        to="/evidence-coverage"
        className="flex items-center justify-between border-t border-border px-4 py-2.5 text-[11.5px] text-muted-foreground transition-colors hover:text-foreground"
      >
        Open evidence coverage <ArrowRight className="h-3 w-3" />
      </Link>
    </section>
  );
}