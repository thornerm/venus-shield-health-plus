import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { loadRegulatoryCompliance } from '@/lib/regulatoryCompliance';

const STATUS_RISK = { non_compliant: 62, partial: 42, not_assessed: 30, compliant: 0 };

const COLUMNS = [
  { key: 'violations', label: 'Violations', thresholds: [2, 4] },
  { key: 'nonCompliant', label: 'Non-compliant evidence', thresholds: [2, 5] },
  { key: 'evidenceGaps', label: 'Evidence gaps', thresholds: [2, 5] },
  { key: 'actionsOpen', label: 'Open actions', thresholds: [3, 6] },
  { key: 'notAssessed', label: 'Not assessed', thresholds: [1, 2] },
];

const HEAT = [
  'bg-[#F3FCF7] text-[#05603A] ring-[#ABEFC6]',
  'bg-[#FEF6E7] text-[#8A4B12] ring-[#F2D9BE]',
  'bg-[#FDEDE3] text-[#9A3412] ring-[#F7CDB4]',
  'bg-[#FBDCD6] text-[#912018] ring-[#F2C7C2]',
];

const RISK_TIERS = [
  { min: 75, label: 'Critical', className: 'bg-[#B42318] text-white' },
  { min: 55, label: 'High', className: 'bg-[#DC6803] text-white' },
  { min: 30, label: 'Moderate', className: 'bg-[#FDF3E7] text-[#8A4B12] ring-1 ring-inset ring-[#F2D9BE]' },
  { min: 0, label: 'Low', className: 'bg-[#ECFDF3] text-[#067647] ring-1 ring-inset ring-[#ABEFC6]' },
];

const tierFor = (score) => RISK_TIERS.find((t) => score >= t.min);
const heatFor = (value, [first, second]) => (value <= 0 ? 0 : value <= first ? 1 : value <= second ? 2 : 3);
const clamp = (value) => Math.max(0, Math.min(100, Math.round(value)));
const sum = (rows, pick) => rows.reduce((total, row) => total + pick(row), 0);

const rowRisk = (row) =>
  clamp(
    STATUS_RISK[row.status] +
      Math.min(row.violations, 3) * 8 +
      Math.min(row.nonCompliant, 3) * 6 +
      Math.min(row.actionsOpen, 3) * 3
  );

function buildCategories(rows) {
  const byFramework = new Map();
  rows.forEach((row) => {
    byFramework.set(row.framework, [...(byFramework.get(row.framework) || []), row]);
  });
  return [...byFramework.entries()]
    .map(([framework, list]) => ({
      framework,
      requirements: list.length,
      nonCompliantRows: list.filter((row) => row.status === 'non_compliant').length,
      score: Math.round(sum(list, rowRisk) / list.length),
      violations: sum(list, (row) => row.violations),
      nonCompliant: sum(list, (row) => row.nonCompliant),
      evidenceGaps: sum(list, (row) => Math.max(0, row.evidenceCount - row.current)),
      actionsOpen: sum(list, (row) => row.actionsOpen),
      notAssessed: list.filter((row) => row.status === 'not_assessed').length,
    }))
    .sort((a, b) => b.score - a.score);
}

function Legend() {
  const labels = ['Clear', 'Watch', 'At risk', 'Critical'];
  return (
    <div className="flex flex-wrap items-center gap-2">
      {HEAT.map((className, i) => (
        <span key={labels[i]} className="inline-flex items-center gap-1.5">
          <span className={`h-2.5 w-2.5 rounded-[2px] ring-1 ring-inset ${className}`} />
          <span className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">{labels[i]}</span>
        </span>
      ))}
    </div>
  );
}

export default function RegulatoryHeatmap() {
  const [rows, setRows] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    loadRegulatoryCompliance()
      .then((data) => setRows(data.rows))
      .catch(() => setFailed(true));
  }, []);

  const categories = useMemo(() => (rows ? buildCategories(rows) : []), [rows]);

  if (failed) {
    return (
      <div className="mb-6 rounded-lg border border-border bg-card px-4 py-3 text-[12px] text-muted-foreground">
        The regulatory heatmap could not be loaded. Try again in a moment.
      </div>
    );
  }

  if (!rows) {
    return (
      <div className="mb-6 rounded-lg border border-border bg-card px-4 py-8 text-center text-[12px] text-muted-foreground">
        Measuring regulatory risk…
      </div>
    );
  }

  return (
    <section className="mb-6 overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex flex-col gap-2 border-b border-border px-4 py-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-[13px] font-medium tracking-[-0.01em] text-foreground">Regulatory risk by category</h2>
          <p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-muted-foreground">
            Colour depth follows the number of open issues in each area, and categories are ordered by risk. The darkest
            rows need attention first.
          </p>
        </div>
        <Legend />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px]">
          <thead>
            <tr className="border-b border-border bg-muted text-left">
              <th className="px-4 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                Category
              </th>
              <th className="px-2 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                Risk
              </th>
              {COLUMNS.map((column) => (
                <th
                  key={column.key}
                  className="px-2 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground"
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {categories.map((category) => {
              const tier = tierFor(category.score);
              return (
                <tr key={category.framework}>
                  <td className="px-4 py-2.5">
                    <p className="text-[12px] font-medium text-foreground">{category.framework}</p>
                    <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                      {category.requirements} requirement{category.requirements === 1 ? '' : 's'}
                      {category.nonCompliantRows ? ` · ${category.nonCompliantRows} non-compliant` : ''}
                    </p>
                  </td>
                  <td className="px-2 py-2">
                    <span
                      className={`flex w-[76px] flex-col items-center justify-center rounded-[3px] py-1 ${tier.className}`}
                    >
                      <span className="font-mono text-[13px] leading-none">{category.score}</span>
                      <span className="mt-1 text-[9px] font-medium uppercase tracking-[0.1em]">{tier.label}</span>
                    </span>
                  </td>
                  {COLUMNS.map((column) => {
                    const value = category[column.key];
                    return (
                      <td key={column.key} className="px-2 py-2">
                        <span
                          className={`flex h-9 min-w-[48px] items-center justify-center rounded-[3px] font-mono text-[11.5px] ring-1 ring-inset ${HEAT[heatFor(value, column.thresholds)]}`}
                        >
                          {value}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Link
        to="/regulatory-compliance"
        className="flex items-center justify-between border-t border-border px-4 py-2.5 text-[11.5px] text-muted-foreground transition-colors hover:text-foreground"
      >
        Open requirement compliance <ArrowRight className="h-3 w-3" />
      </Link>
    </section>
  );
}