import { Fragment } from 'react';
import StatusPill from '@/components/StatusPill';
import { STATUS_LABEL, STATUS_TONE } from '@/lib/regulatoryCompliance';

const HEADERS = ['Requirement', 'Status', 'Violations', 'Non-compliant items', 'Evidence current', 'Corrective actions'];

const num = (value, danger) =>
  `font-mono text-[11.5px] ${value && danger ? 'text-[#B42318]' : value ? 'text-foreground' : 'text-muted-foreground'}`;

export default function RequirementComplianceTable({ rows }) {
  const frameworks = [...new Set(rows.map((r) => r.framework))];
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="border-b border-border px-4 py-3">
        <h2 className="text-[13px] font-medium tracking-[-0.01em] text-foreground">Compliance status by regulatory requirement</h2>
        <p className="mt-1 max-w-3xl text-[11px] leading-relaxed text-muted-foreground">
          Violations are blocked governed actions matched to the requirement's policies. Non-compliant items are evidence records that are
          expired, missing, rejected or past their validity date. Corrective actions are remediation tasks opened against those policies or
          evidence items.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <thead>
            <tr className="border-b border-border bg-muted text-left">
              {HEADERS.map((header) => (
                <th key={header} className="px-4 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {frameworks.map((framework) => (
              <Fragment key={framework}>
                <tr className="bg-muted/50">
                  <td colSpan={HEADERS.length} className="px-4 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    {framework}
                  </td>
                </tr>
                {rows
                  .filter((row) => row.framework === framework)
                  .map((row) => (
                    <tr key={row.key} className="align-top">
                      <td className="max-w-[300px] px-4 py-2.5">
                        <p className="text-[12px] leading-snug text-foreground">{row.label}</p>
                        <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                          {row.key}
                          {row.codes.length ? ` · ${row.codes.join(', ')}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusPill tone={STATUS_TONE[row.status]}>{STATUS_LABEL[row.status]}</StatusPill>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={num(row.violations, true)}>{row.violations}</span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={num(row.nonCompliant, true)}>{row.nonCompliant}</span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={num(row.current)}>
                          {row.evidenceCount ? `${row.current} of ${row.evidenceCount}` : 'none'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="font-mono text-[11.5px] text-foreground">{row.actionsDone}</span>
                        <span className="text-[11px] text-muted-foreground"> done</span>
                        <span className="mx-1 text-border">·</span>
                        <span className="font-mono text-[11.5px] text-foreground">{row.actionsOpen}</span>
                        <span className="text-[11px] text-muted-foreground"> open</span>
                      </td>
                    </tr>
                  ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}