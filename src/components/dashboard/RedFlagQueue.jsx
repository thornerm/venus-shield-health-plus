import { Link } from 'react-router-dom';
import { ArrowUpRight, Bot } from 'lucide-react';

const TONE = { critical: 'text-[#B42318]', warning: 'text-[#8A4B12]', info: 'text-primary' };

export default function RedFlagQueue({ flags = [], emptyMessage }) {
  const shown = flags.slice(0, 5);
  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--theme-destructive-background-1))]" />
          <h2 className="text-[13px] font-medium tracking-[-0.01em] text-foreground">Red-flag queue</h2>
          <span className="font-mono text-[11px] text-muted-foreground">{flags.length}</span>
        </div>
        <Link to="/register" className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground transition-colors hover:text-foreground">
          Open register <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
      <ul className="divide-y divide-border">
        {shown.map((f) => (
          <li key={f.key} className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-[hsl(var(--theme-secondary-background-1))]">
            <div className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[3px] ${f.severity === 'critical' ? 'bg-[#FDF0EE] text-[#B42318]' : 'bg-[#FDF8F1] text-[#8A4B12]'}`}>
              <Bot className="h-3.5 w-3.5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <p className="truncate font-mono text-[12.5px] text-foreground">{f.subject}</p>
                <span className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">{f.rule}</span>
              </div>
              <p className={`mt-1 text-[12px] leading-snug ${TONE[f.severity]}`}>{f.detail}</p>
              {f.meta && <p className="mt-0.5 text-[11px] text-muted-foreground">{f.meta}</p>}
            </div>
          </li>
        ))}
        {!shown.length && (
          <li className="px-4 py-8 text-center text-[12px] text-muted-foreground">
            {emptyMessage || 'No open flags.'}
          </li>
        )}
      </ul>
      <div className="border-t border-border bg-muted px-4 py-2.5">
        <p className="text-[11px] text-muted-foreground">
          Rules <span className="font-mono">R-01 … R-12</span> run on every load. PRD-sourced and PROPOSED rules are labelled on the register.
        </p>
      </div>
    </section>
  );
}