import StatusPill from '@/components/StatusPill';
import { STATUS_LABEL, STATUS_TONE } from '@/lib/compliance';

export default function ScoreCard({ summary, totalControls }) {
  const { score, status, assessed } = summary;
  return (
    <div className="rounded-lg border border-border border-t-2 border-t-gold bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground">Compliance score</p>
          <p className="mt-2 font-mono text-[44px] leading-none tracking-[-0.02em] text-foreground">
            {score === null ? '—' : score}
            {score !== null && <span className="ml-1 text-[16px] text-muted-foreground">%</span>}
          </p>
        </div>
        <StatusPill tone={STATUS_TONE[status]} className="text-[12px]">{STATUS_LABEL[status]}</StatusPill>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${score || 0}%` }} />
      </div>
      <p className="mt-3 text-[11.5px] leading-snug text-muted-foreground">
        {score === null
          ? 'No control has records yet, so there is nothing to score.'
          : `Weighted across ${assessed} of ${totalControls} controls that have records. Controls with no records are not scored.`}
      </p>
    </div>
  );
}