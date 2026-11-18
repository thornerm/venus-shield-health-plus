import { Link } from 'react-router-dom';
import StatusPill from '@/components/StatusPill';
import { STATUS_LABEL, STATUS_TONE } from '@/lib/compliance';

export default function ControlTable({ controls }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="border-b border-border px-4 py-3">
        <h2 className="text-[13px] font-medium text-foreground">Compliance status by control</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px]">
          <thead>
            <tr className="border-b border-border bg-muted text-left">
              {['Control', 'Status', 'Adherence', ''].map((h) => (
                <th key={h} className="px-4 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {controls.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3">
                  <p className="text-[12.5px] text-foreground">{c.label}</p>
                  <p className="mt-0.5 font-mono text-[10.5px] text-muted-foreground">{c.standard}</p>
                </td>
                <td className="px-4 py-3"><StatusPill tone={STATUS_TONE[c.status]}>{STATUS_LABEL[c.status]}</StatusPill></td>
                <td className="px-4 py-3">
                  {c.pct === null ? (
                    <span className="text-[12px] text-muted-foreground">No records</span>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div className="h-1.5 w-28 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${c.pct}%` }} />
                      </div>
                      <span className="font-mono text-[11.5px] text-foreground">{c.passed} / {c.total} · {c.pct}%</span>
                    </div>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link to={c.to} className="text-[11.5px] text-primary hover:underline">Open →</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}