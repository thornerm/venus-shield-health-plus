import { CheckCircle2, AlertTriangle, Copy } from 'lucide-react';
import StatusPill from '@/components/StatusPill';

const TONE = { approved: 'ok', delivered: 'ok', in_review: 'warning', draft: 'neutral' };

export default function PolicyImportPreview({ rows, included, onToggle }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <div className="max-h-[320px] overflow-y-auto">
        <table className="w-full min-w-[720px]">
          <thead className="sticky top-0 bg-muted">
            <tr className="text-left">
              {['', 'Row', 'Policy', 'Template', 'Status', 'Note'].map((h) => (
                <th key={h} className="px-3 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card">
            {rows.map((row) => {
              const blocked = row.issues.length > 0;
              const checked = !blocked && included.has(row.index);
              return (
                <tr key={row.index} className={blocked ? 'opacity-70' : ''}>
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={blocked}
                      onChange={() => onToggle(row.index)}
                      aria-label={`Include row ${row.index}`}
                      className="h-3.5 w-3.5 accent-[hsl(var(--primary))]"
                    />
                  </td>
                  <td className="px-3 py-2 font-mono text-[11px] text-muted-foreground">{row.index}</td>
                  <td className="px-3 py-2">
                    <p className="text-[12px] text-foreground"><span className="mr-1.5 font-mono text-[10.5px] text-muted-foreground">{row.code}</span>{row.title}</p>
                  </td>
                  <td className="px-3 py-2 font-mono text-[10.5px] text-muted-foreground">{row.template_key || '—'}</td>
                  <td className="px-3 py-2"><StatusPill tone={TONE[row.status] || 'neutral'}>{row.status.replace('_', ' ')}</StatusPill></td>
                  <td className="px-3 py-2">
                    {row.issues.map((issue) => (
                      <p key={issue} className="flex items-center gap-1 text-[11px] text-[hsl(var(--theme-destructive-text-1))]">
                        <AlertTriangle className="h-3 w-3 shrink-0" /> {issue}
                      </p>
                    ))}
                    {!blocked && row.duplicateOf && (
                      <p className="flex items-center gap-1 text-[11px] text-[hsl(var(--theme-foreground-text-1))]">
                        <Copy className="h-3 w-3 shrink-0" /> Already in the library
                      </p>
                    )}
                    {row.warnings.map((warning) => (
                      <p key={warning} className="text-[11px] text-muted-foreground">{warning}</p>
                    ))}
                    {!blocked && !row.duplicateOf && !row.warnings.length && (
                      <p className="flex items-center gap-1 text-[11px] text-[hsl(var(--theme-primary-foreground-text-1))]">
                        <CheckCircle2 className="h-3 w-3 shrink-0" /> Ready
                      </p>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}