import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import StatusPill from '@/components/StatusPill';

const REVIEW = {
  pending_check: { label: 'Check queued', tone: 'warning' },
  incomplete: { label: 'Incomplete', tone: 'critical' },
  reminder_sent: { label: 'Reminder sent', tone: 'warning' },
  pending_verification: { label: 'Awaiting owner', tone: 'info' },
  verified: { label: 'Verified', tone: 'ok' },
};

export default function EvidenceSidebar({ items, total, loading, hasMore, loadingMore, onLoadMore }) {
  const open = items.filter((i) => i.review_status !== 'verified');
  const openCount = total ?? open.length;

  return (
    <aside className="space-y-3">
      <section className="rounded-lg border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-[13px] font-medium text-foreground">Your open submissions</h2>
          <span className="font-mono text-[11px] text-muted-foreground">{openCount}</span>
        </div>

        {loading ? (
          <p className="px-4 py-4 text-[11.5px] text-muted-foreground">Loading submissions…</p>
        ) : open.length === 0 ? (
          <div className="flex items-start gap-2 px-4 py-4">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 text-primary" />
            <p className="text-[11.5px] text-muted-foreground">Everything submitted is verified. Nothing to chase.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {open.map((item) => {
              const review = REVIEW[item.review_status] || REVIEW.pending_check;
              const missing = item.missing_requirements || [];
              return (
                <div key={item.id} className="px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[12px] leading-snug text-foreground">{item.title}</p>
                    <StatusPill tone={review.tone}>{review.label}</StatusPill>
                  </div>
                  <p className="mt-1 text-[10.5px] text-muted-foreground">
                    {item.type?.replace('_', ' ')}
                    {item.vendor_name ? ` · ${item.vendor_name}` : ''}
                    {item.valid_until ? ` · valid to ${item.valid_until}` : ''}
                  </p>
                  {missing.length > 0 && (
                    <ul className="mt-1.5 space-y-0.5">
                      {missing.map((m) => (
                        <li key={m} className="flex items-start gap-1.5 text-[10.5px] text-[hsl(var(--theme-destructive-text-1))]">
                          <AlertTriangle className="mt-[2px] h-3 w-3 shrink-0" />
                          <span className="leading-snug">{m}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {hasMore && (
          <div className="border-t border-border px-4 py-2">
            <button onClick={onLoadMore} disabled={loadingMore} className="text-[11px] text-primary hover:underline disabled:opacity-50">
              {loadingMore ? 'Loading…' : `Show ${Math.max(openCount - items.length, 0)} more`}
            </button>
          </div>
        )}
      </section>

      <p className="px-1 text-[10.5px] leading-relaxed text-muted-foreground">
        The guide reads your submissions and the active questionnaire. It cannot mark anything verified — that stays with the agent owner.
      </p>
    </aside>
  );
}