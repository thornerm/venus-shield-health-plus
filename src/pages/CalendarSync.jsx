import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, CalendarPlus, ArrowUpRight } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import StatusPill from '@/components/StatusPill';
import { buildCalendarDeadlines, summarizeDeadlines } from '@/lib/calendarDeadlines';
import { fmtDate } from '@/lib/format';
import { listAll } from '@/lib/listAll';

const FILTERS = [
  { key: 'all', label: 'All deadlines' },
  { key: 'evidence', label: 'Evidence reviews' },
  { key: 'remediation', label: 'Threat remediation' },
  { key: 'overdue', label: 'Overdue' },
];

const PRIORITY_TONE = { high: 'critical', medium: 'warning', low: 'ok' };

export default function CalendarSync() {
  const [evidence, setEvidence] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [evidenceRows, taskRows] = await Promise.all([
      listAll(base44.entities.EvidenceItem),
      listAll(base44.entities.RenewalTask),
    ]);
    setEvidence(evidenceRows);
    setTasks(taskRows);
    setLoading(false);
  }, []);

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, [load]);

  const deadlines = useMemo(() => buildCalendarDeadlines({ evidence, tasks }), [evidence, tasks]);
  const summary = summarizeDeadlines(deadlines);

  const visible = useMemo(() => {
    if (filter === 'all') return deadlines;
    if (filter === 'overdue') return deadlines.filter((item) => item.days < 0);
    return deadlines.filter((item) => item.kind === filter);
  }, [deadlines, filter]);

  const countFor = (key) => {
    if (key === 'all') return summary.total;
    if (key === 'overdue') return summary.overdue;
    return summary[key];
  };

  if (loading) {
    return <div className="py-20 text-center text-[12px] text-muted-foreground">Collecting deadlines…</div>;
  }

  return (
    <div>
      <PageHeader
        eyebrow="Schedule · evidence and remediation"
        title="Calendar sync"
        description="Every evidence review deadline and open threat remediation task in one schedule, so the dates that gate a hospital review land on the calendar you actually look at."
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Deadlines" value={summary.total} hint="Evidence validity dates and open remediation tasks" />
        <StatCard label="Evidence reviews" value={summary.evidence} hint="Items whose validity date is recorded" />
        <StatCard label="Threat remediation" value={summary.remediation} hint="Open tasks tied to agent exposures" />
        <StatCard
          label="Overdue"
          value={summary.overdue}
          tone={summary.overdue ? 'danger' : 'ok'}
          hint={`${summary.next7} due in the next 7 days`}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px]">
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex flex-wrap items-center gap-1.5 border-b border-border px-4 py-3">
            {FILTERS.map((option) => (
              <button
                key={option.key}
                onClick={() => setFilter(option.key)}
                className={`rounded-[3px] px-2.5 py-1.5 text-[11.5px] transition-colors ${
                  filter === option.key
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-border bg-card text-muted-foreground hover:text-foreground'
                }`}
              >
                {option.label}
                <span
                  className={`ml-1.5 font-mono text-[10.5px] ${
                    filter === option.key ? 'text-white/60' : 'text-muted-foreground/70'
                  }`}
                >
                  {countFor(option.key)}
                </span>
              </button>
            ))}
          </div>

          <ul className="divide-y divide-border">
            {visible.map((item) => (
              <li key={item.key} className="flex items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusPill tone={PRIORITY_TONE[item.priority]}>{item.priority}</StatusPill>
                    <span className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                      {item.kind === 'evidence' ? 'evidence review' : 'threat remediation'}
                    </span>
                  </div>
                  <p className="mt-1 text-[12.5px] leading-snug text-foreground">{item.title}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{item.detail}</p>
                  <p className="mt-0.5 text-[10.5px] text-muted-foreground">Owner · {item.owner}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-mono text-[11px] text-foreground">{fmtDate(item.date)}</p>
                  <p className={`mt-0.5 text-[10.5px] ${item.days < 0 ? 'text-[#B42318]' : 'text-muted-foreground'}`}>
                    {item.days < 0 ? `${Math.abs(item.days)}d overdue` : item.days === 0 ? 'due today' : `in ${item.days}d`}
                  </p>
                  <Link to={item.to} className="mt-1 inline-flex items-center gap-1 text-[10.5px] text-primary hover:underline">
                    Open <ArrowUpRight className="h-2.5 w-2.5" />
                  </Link>
                </div>
              </li>
            ))}
            {!visible.length && (
              <li className="px-4 py-10 text-center text-[12px] text-muted-foreground">
                Nothing in this view. Deadlines appear here as evidence validity dates and remediation task due dates are recorded.
              </li>
            )}
          </ul>
        </div>

        <div className="space-y-4">
          <section className="rounded-lg border border-border bg-card p-4">
            <h2 className="flex items-center gap-2 text-[13px] font-medium text-foreground">
              <CalendarPlus className="h-3.5 w-3.5 text-muted-foreground" /> Google Calendar
            </h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
              Not connected yet. Choose how to connect it in the chat, your own account for the whole workspace or one
              calendar per user, and this panel finishes setup.
            </p>
            <ul className="mt-3 space-y-1.5">
              {[
                'One all-day event per deadline, titled with the evidence or task.',
                'Existing events are updated in place, never duplicated.',
                'Removing a deadline here never deletes an event you own.',
              ].map((line) => (
                <li key={line} className="flex gap-2 text-[11px] leading-snug text-muted-foreground">
                  <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-primary" />
                  {line}
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-lg border border-border bg-card p-4">
            <h2 className="flex items-center gap-2 text-[13px] font-medium text-foreground">
              <CalendarClock className="h-3.5 w-3.5 text-muted-foreground" /> Where these dates come from
            </h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
              Evidence validity dates on the evidence record, and due dates on open remediation tasks raised against agent
              exposures. Nothing is inferred: a deadline without a recorded date stays off the schedule.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}