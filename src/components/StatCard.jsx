import { cn } from '@/lib/utils';

const TONES = {
  neutral: 'text-foreground',
  danger: 'text-[#B42318]',
  warn: 'text-[#B54708]',
  ok: 'text-[#067647]',
};

export default function StatCard({ label, value, suffix, hint, tone = 'neutral', meta }) {
  return (
    <div className="rounded-lg border border-border border-t-2 border-t-gold bg-card p-4">
      <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground">{label}</p>
      <div className="mt-2.5 flex items-baseline gap-1.5">
        <span className={cn('font-mono text-[26px] leading-none tracking-[-0.02em]', TONES[tone])}>{value}</span>
        {suffix && <span className="text-[12px] text-muted-foreground">{suffix}</span>}
      </div>
      {hint && <p className="mt-2 text-[11.5px] leading-snug text-muted-foreground">{hint}</p>}
      {meta && <p className="mt-2 text-[10px] font-mono uppercase tracking-wider text-muted-foreground/70">{meta}</p>}
    </div>
  );
}