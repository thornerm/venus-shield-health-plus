import { useState } from 'react';
import { ChevronRight, ShieldCheck, ShieldAlert, Ban } from 'lucide-react';
import { cn } from '@/lib/utils';
import StatusPill from '@/components/StatusPill';

const VERDICT = {
  allow: { label: 'allowed', tone: 'ok', Icon: ShieldCheck, chip: 'bg-[#ECFDF3] text-[#067647]' },
  approval_required: { label: 'held', tone: 'warning', Icon: ShieldAlert, chip: 'bg-[#FDF3E7] text-[#8A4B12]' },
  blocked: { label: 'blocked', tone: 'critical', Icon: Ban, chip: 'bg-[#FDF0EE] text-[#912018]' },
};

const fmt = (iso) =>
  iso ? new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';

export default function ActivityFeedItem({ record }) {
  const [open, setOpen] = useState(false);
  const v = VERDICT[record.decision] || VERDICT.allow;
  const Icon = v.Icon;

  return (
    <div className="border-b border-border last:border-0">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-start gap-3 px-3 py-3 text-left hover:bg-muted/40">
        <span className={cn('mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full', v.chip)}>
          <Icon className="h-3.5 w-3.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[12.5px] leading-snug text-foreground">
            <span className="font-medium">{record.agent_name || record.agent_id}</span>{' '}
            <span className="text-muted-foreground">{(record.action_type || '').replace(/_/g, ' ')}</span>{' '}
            <span className="text-muted-foreground">on</span> <span className="font-mono text-[11.5px]">{record.target_system}</span>
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] text-muted-foreground">
            <span className="font-mono">{fmt(record.created_date)}</span>
            <span>·</span>
            <span>{record.source}</span>
            <span>·</span>
            <span>{record.environment}</span>
            {Number(record.amount_usd) > 0 && <span className="font-mono">· ${Number(record.amount_usd).toLocaleString()}</span>}
            {record.request_uid && <span className="font-mono">· {record.request_uid}</span>}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <StatusPill tone={v.tone}>{v.label}</StatusPill>
          <ChevronRight className={cn('h-3.5 w-3.5 text-muted-foreground transition-transform', open && 'rotate-90')} />
        </span>
      </button>

      {open && (
        <div className="space-y-3 border-t border-border bg-muted/30 px-3 py-3 pl-[52px]">
          <div className="grid gap-2 text-[11px] sm:grid-cols-2">
            <p><span className="text-muted-foreground">Status: </span>{String(record.status || '').replace(/_/g, ' ')}</p>
            <p><span className="text-muted-foreground">Requested by: </span>{record.requested_by || '—'}</p>
            <p><span className="text-muted-foreground">Decided by: </span>{record.decided_by || '—'}</p>
            <p><span className="text-muted-foreground">Blast radius: </span>{record.blast_radius_score} · {String(record.reversibility || '').replace(/_/g, ' ')}</p>
          </div>
          {(record.reasons || []).length > 0 && (
            <div>
              <p className="mb-1 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Trace</p>
              <ul className="space-y-1">
                {record.reasons.map((line, i) => (
                  <li key={i} className="font-mono text-[10.5px] leading-relaxed text-muted-foreground">{line}</li>
                ))}
              </ul>
            </div>
          )}
          {record.params && Object.keys(record.params).length > 0 && (
            <div>
              <p className="mb-1 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Parameters</p>
              <pre className="overflow-x-auto rounded border border-border bg-card p-2 font-mono text-[10.5px] leading-relaxed text-muted-foreground">
                {JSON.stringify(record.params, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}