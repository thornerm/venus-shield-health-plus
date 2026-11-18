import { cn } from '@/lib/utils';

const TONES = {
  critical: 'bg-[#FDF0EE] text-[#912018] ring-[#F2C7C2]',
  warning: 'bg-[#FDF3E7] text-[#8A4B12] ring-[#F2D9BE]',
  ok: 'bg-[#ECFDF3] text-[#067647] ring-[#ABEFC6]',
  info: 'bg-muted text-primary ring-border',
  neutral: 'bg-muted text-muted-foreground ring-border',
  accent: 'bg-accent text-primary ring-primary/20',
};

export default function StatusPill({ tone = 'neutral', children, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-[3px] px-1.5 py-0.5 text-[10.5px] font-medium leading-[1.4] ring-1 whitespace-nowrap',
        TONES[tone] || TONES.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}

export const STATUS_TONE = {
  approved: 'ok', delivered: 'ok', active: 'ok', connected: 'ok', signed: 'ok', bound: 'ok', current: 'ok',
  in_review: 'warning', in_progress: 'info', draft: 'neutral', intake: 'neutral', pending: 'neutral', suggested: 'warning',
  stale: 'warning', needs_evidence: 'warning', needs_input: 'info', follow_up: 'warning', in_review_baa: 'warning',
  none: 'critical', gap: 'critical', expired: 'critical', rejected: 'critical', critical: 'critical',
  revoked: 'neutral', disconnected: 'critical', superseded: 'neutral', unmatched: 'neutral', submitted: 'info',
};