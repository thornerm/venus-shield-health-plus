import { Check, RotateCcw } from 'lucide-react';
import StatusPill from '@/components/StatusPill';
import { daysUntil, fmtDateTime } from '@/lib/format';

const SEVERITY = {
  critical: { tone: 'critical', edge: 'border-l-[#B42318]' },
  warning: { tone: 'warning', edge: 'border-l-[#B54708]' },
  info: { tone: 'info', edge: 'border-l-primary' },
};

export default function NotificationList({ notifications, bindings, onRead, onRenew }) {
  if (!notifications.length) {
    return (
      <p className="px-4 py-8 text-center text-[12px] text-muted-foreground">
        No notifications yet. The daily check posts one here the first time a binding enters its 30-day window.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border">
      {notifications.map((n) => {
        const severity = SEVERITY[n.severity] || SEVERITY.warning;
        const binding = bindings.find((b) => b.id === n.binding_id);
        const left = binding ? daysUntil(binding.expires_date) : null;
        const closed = binding?.renewal_status === 'renewed';

        return (
          <li key={n.id} className={`border-l-2 px-4 py-3 ${severity.edge} ${n.status === 'read' ? 'opacity-70' : ''}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="max-w-[52ch] text-[12.5px] font-medium leading-snug text-foreground">{n.title}</p>
              <div className="flex items-center gap-1.5">
                {n.category === 'escalation' && <StatusPill tone="critical">escalation</StatusPill>}
                <StatusPill tone={n.status === 'read' ? 'neutral' : severity.tone}>{n.status}</StatusPill>
              </div>
            </div>

            <p className="mt-1 max-w-[68ch] text-[11.5px] leading-relaxed text-muted-foreground">{n.message}</p>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted-foreground">
              <span className="text-foreground">
                {n.recipient_name} · {n.recipient_role}
              </span>
              {n.recipient_email && <span>{n.recipient_email}</span>}
              <span>·</span>
              <span>{fmtDateTime(n.created_date)}</span>
              {left !== null && (
                <>
                  <span>·</span>
                  <span className={left <= 7 && !closed ? 'text-[#912018]' : ''}>
                    {closed ? 'renewed' : left >= 0 ? `${left} day(s) to expiry` : `expired ${Math.abs(left)} day(s) ago`}
                  </span>
                </>
              )}
            </div>

            <div className="mt-2 flex flex-wrap gap-2">
              {n.status === 'unread' && (
                <button
                  onClick={() => onRead(n)}
                  className="inline-flex items-center gap-1 rounded-[3px] border border-border px-2 py-1 text-[11px] text-foreground hover:bg-muted"
                >
                  <Check className="h-3 w-3" /> Mark read
                </button>
              )}
              {binding && !closed && (
                <button
                  onClick={() => onRenew(n, binding)}
                  className="inline-flex items-center gap-1 rounded-[3px] border border-border px-2 py-1 text-[11px] text-foreground hover:bg-muted"
                >
                  <RotateCcw className="h-3 w-3" /> Record renewal
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}