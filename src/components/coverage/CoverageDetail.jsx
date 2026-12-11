import { Link } from 'react-router-dom';
import { ArrowUpRight, Bot, FileCheck2, FileText } from 'lucide-react';
import StatusPill from '@/components/StatusPill';
import { COVERAGE_LABEL, COVERAGE_TONE, evidenceState } from '@/lib/evidenceCoverage';
import { fmtDate } from '@/lib/format';

function Column({ icon: Icon, title, count, empty, children }) {
  return (
    <div>
      <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        <Icon className="h-3 w-3" /> {title} · {count}
      </p>
      {count === 0 ? (
        <p className="mt-1.5 text-[11px] text-[hsl(var(--theme-destructive-text-1))]">{empty}</p>
      ) : (
        <ul className="mt-1.5 space-y-1.5">{children}</ul>
      )}
    </div>
  );
}

export default function CoverageDetail({ row }) {
  return (
    <div className="border-t border-border bg-muted px-4 py-3">
      <div className="grid gap-5 lg:grid-cols-3">
        <Column icon={FileCheck2} title="Evidence" count={row.evidence.length} empty="No evidence linked">
          {row.evidence.map((item) => {
            const state = evidenceState(item);
            return (
              <li key={item.id} className="rounded-[3px] border border-border bg-card px-2 py-1.5">
                <p className="text-[11.5px] leading-snug text-foreground">{item.title}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <StatusPill tone={COVERAGE_TONE[state]}>{COVERAGE_LABEL[state]}</StatusPill>
                  <span className="text-[10px] text-muted-foreground">
                    {String(item.type || '').replace(/_/g, ' ')} · valid to {fmtDate(item.valid_until)}
                  </span>
                </div>
              </li>
            );
          })}
        </Column>

        <Column icon={FileText} title="Policies" count={row.policies.length} empty="No policy linked">
          {row.policies.map((policy) => (
            <li key={policy.id} className="flex items-center justify-between gap-2 border-b border-dashed border-border pb-1">
              <span className="min-w-0 truncate text-[11.5px] text-foreground">
                <span className="font-mono text-[10px] text-muted-foreground">{policy.code}</span> {policy.title}
              </span>
              <StatusPill tone={policy.status === 'approved' || policy.status === 'delivered' ? 'ok' : 'warning'}>
                {String(policy.status || 'draft').replace(/_/g, ' ')}
              </StatusPill>
            </li>
          ))}
        </Column>

        <Column icon={Bot} title="Agents" count={row.agents.length} empty="No agent linked">
          {row.agents.map((name) => (
            <li key={name} className="border-b border-dashed border-border pb-1 text-[11.5px] text-foreground">{name}</li>
          ))}
        </Column>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
        <p className="text-[10.5px] text-muted-foreground">
          Last reviewed {fmtDate(row.lastReviewed)} ·{' '}
          {row.issues.length ? `flags: ${row.issues.join(', ')}` : 'no open flags'}
        </p>
        <Link to={row.to} className="inline-flex items-center gap-1 text-[10.5px] text-primary hover:underline">
          {row.kind === 'regulatory' ? 'Open regulatory tracker' : 'Open questionnaire'} <ArrowUpRight className="h-2.5 w-2.5" />
        </Link>
      </div>
    </div>
  );
}