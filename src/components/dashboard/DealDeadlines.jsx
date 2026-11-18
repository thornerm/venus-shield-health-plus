import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock } from 'lucide-react';
import StatusPill from '@/components/StatusPill';
import { daysUntil, fmtDate } from '@/lib/format';

const PLAN = { deal_readiness_sprint: 'Readiness sprint', retainer_starter: 'Retainer · Starter', retainer_growth: 'Retainer · Growth' };

function urgency(days) {
  if (days === null) return { tone: 'neutral', label: 'No deadline', row: '' };
  if (days < 0) return { tone: 'critical', label: `${Math.abs(days)}d overdue`, row: 'bg-[#FDF3F2]' };
  if (days <= 7) return { tone: 'critical', label: `${days}d left`, row: 'bg-[#FDF3F2]' };
  if (days <= 14) return { tone: 'warning', label: `${days}d left`, row: 'bg-[#FDF8F0]' };
  return { tone: 'ok', label: `${days}d left`, row: '' };
}

export default function DealDeadlines({ intakes }) {
  const rows = intakes
    .map((d) => ({ ...d, days: d.review_deadline ? daysUntil(d.review_deadline) : null }))
    .sort((a, b) => (a.days === null) - (b.days === null) || a.days - b.days);
  const urgent = rows.filter((r) => r.days !== null && r.days <= 7).length;

  return (
    <section className="mb-6 rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="flex items-center gap-2 text-[13px] font-medium text-foreground">
          <CalendarClock className="h-4 w-4 text-muted-foreground" /> Active deals by review deadline
        </h2>
        <span className="text-[11px] text-muted-foreground">
          {rows.length} deal{rows.length === 1 ? '' : 's'}{urgent > 0 && ` · ${urgent} due within 7 days`}
        </span>
      </div>
      {rows.length === 0 ? (
        <p className="px-4 py-6 text-center text-[12px] text-muted-foreground">No deal intakes recorded yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((d) => {
            const u = urgency(d.days);
            return (
              <li key={d.id} className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${u.row}`}>
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-foreground">{d.hospital_name || 'Hospital not set'}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {d.client_name} · {PLAN[d.plan] || d.plan}
                    {d.deal_value ? ` · $${Number(d.deal_value).toLocaleString()}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[11.5px] text-muted-foreground">{fmtDate(d.review_deadline)}</span>
                  <StatusPill tone={u.tone}>{u.label}</StatusPill>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Link to="/questionnaires" className="flex items-center justify-between border-t border-border px-4 py-2.5 text-[11.5px] text-muted-foreground hover:text-foreground">
        Start evidence gathering on questionnaires <ArrowRight className="h-3 w-3" />
      </Link>
    </section>
  );
}