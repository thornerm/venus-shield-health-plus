import { Check } from 'lucide-react';
import StatusPill from '@/components/StatusPill';
import { fmtDate } from '@/lib/format';

const PRIORITY_TONE = { high: 'critical', medium: 'warning', low: 'neutral' };

export default function RenewalTaskList({ tasks, onDone }) {
  if (!tasks.length) {
    return (
      <p className="px-4 py-8 text-center text-[12px] text-muted-foreground">
        No renewal tasks. One is opened only when a notified binding goes 7 days without a recorded renewal.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border">
      {tasks.map((t) => (
        <li key={t.id} className={`px-4 py-3 ${t.status === 'done' ? 'opacity-60' : ''}`}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="text-[12.5px] font-medium leading-snug text-foreground">{t.title}</p>
            <div className="flex items-center gap-1.5">
              <StatusPill tone={PRIORITY_TONE[t.priority] || 'neutral'}>{t.priority}</StatusPill>
              <StatusPill tone={t.status === 'done' ? 'ok' : 'info'}>{t.status.replace('_', ' ')}</StatusPill>
            </div>
          </div>

          <p className="mt-1 max-w-[66ch] text-[11.5px] leading-relaxed text-muted-foreground">{t.description}</p>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted-foreground">
            <span className="text-foreground">{t.assignee_name}</span>
            <span>·</span>
            <span>due {fmtDate(t.due_date)}</span>
            <span>·</span>
            <span>escalated {fmtDate(t.escalated_date)}</span>
            <span>·</span>
            <span className="font-mono">{t.policy_code}</span>
          </div>

          {t.status !== 'done' && (
            <button
              onClick={() => onDone(t)}
              className="mt-2 inline-flex items-center gap-1 rounded-[3px] border border-border px-2 py-1 text-[11px] text-foreground hover:bg-muted"
            >
              <Check className="h-3 w-3" /> Mark done
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}