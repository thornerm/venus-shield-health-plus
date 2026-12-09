import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ClipboardList, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import StatusPill from '@/components/StatusPill';
import { fmtDate, isoDate } from '@/lib/format';
import AssignRemediationDialog from '@/components/threat/AssignRemediationDialog';

const STATUS_TONE = { open: 'info', in_progress: 'warning', done: 'ok' };
const PRIORITY_TONE = { high: 'critical', medium: 'warning', low: 'neutral' };

export default function RemediationPanel({ system, task, policies = [], evidence = [], onChanged }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [calendarNote, setCalendarNote] = useState(null);

  useEffect(() => {
    setProgress(Number(task?.progress) || 0);
  }, [task?.id, task?.progress]);

  // An assigned task lands on the assignee's own calendar straight away.
  const pushToCalendar = async (taskId) => {
    try {
      const res = await base44.functions.invoke('calendarSync', { action: 'push_task', task_id: taskId });
      const data = res.data || {};
      if (data.skipped) return;
      if (!data.connected) {
        setCalendarNote({ tone: 'warn', text: 'Task assigned.', needsConnect: true });
        return;
      }
      if (data.error) {
        setCalendarNote({ tone: 'warn', text: data.error });
        return;
      }
      if (data.created || data.updated) {
        setCalendarNote({ tone: 'ok', text: 'Added to your Google Calendar.' });
      }
    } catch {
      setCalendarNote({ tone: 'warn', text: 'Task assigned, but the calendar did not accept it.' });
    }
  };

  const create = async (form) => {
    setBusy(true);
    setCalendarNote(null);
    try {
      const created = await base44.entities.RenewalTask.create({
        title: form.title.trim(),
        description: form.description,
        assignee_name: form.assignee_name.trim(),
        assignee_email: form.assignee_email.trim(),
        due_date: form.due_date,
        priority: form.priority,
        status: 'open',
        progress: 0,
        system_name: system.name,
        threat_node_id: system.id,
        risk_score: Number(system.score) || 0,
        policy_id: form.policy_id,
        policy_title: form.policy_title,
        evidence_item_id: form.evidence_item_id,
        evidence_title: form.evidence_title,
        agent_name: (system.agents || [])[0] || '',
      });
      setOpen(false);
      await onChanged();
      await pushToCalendar(created.id);
    } finally {
      setBusy(false);
    }
  };

  const patch = async (changes) => {
    setBusy(true);
    try {
      await base44.entities.RenewalTask.update(task.id, changes);
      await onChanged();
    } finally {
      setBusy(false);
    }
  };

  const saveProgress = () => {
    const value = Number(progress) || 0;
    patch({
      progress: value,
      status: value >= 100 ? 'done' : value > 0 ? 'in_progress' : 'open',
      ...(value >= 100 ? { completed_date: isoDate() } : {}),
    });
  };

  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        <ClipboardList className="h-3 w-3" /> Remediation · {system.name}
      </p>

      {!task ? (
        <>
          <p className="mt-2 text-[11.5px] leading-relaxed text-muted-foreground">
            No remediation is assigned to this node yet. Assign an owner and a due date, and tie the task to the policy and
            evidence the fix has to satisfy.
          </p>
          <button
            onClick={() => setOpen(true)}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-[3px] bg-primary px-3 py-1.5 text-[11.5px] font-medium text-primary-foreground"
          >
            Assign remediation
          </button>
        </>
      ) : (
        <>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <StatusPill tone={STATUS_TONE[task.status] || 'neutral'}>{task.status.replace('_', ' ')}</StatusPill>
            <StatusPill tone={PRIORITY_TONE[task.priority] || 'neutral'}>{task.priority}</StatusPill>
          </div>
          <p className="mt-1.5 text-[12.5px] font-medium leading-snug text-foreground">{task.title}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {task.assignee_name} · due {fmtDate(task.due_date)}
            {task.completed_date ? ` · done ${fmtDate(task.completed_date)}` : ''}
          </p>

          <div className="mt-3">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
              <span>Progress</span>
              <span className="font-mono">{Number(task.progress) || 0}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-primary" style={{ width: `${Math.min(Number(task.progress) || 0, 100)}%` }} />
            </div>
            {task.status !== 'done' && (
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={progress}
                  onChange={(event) => setProgress(Number(event.target.value))}
                  className="h-1 flex-1 accent-primary"
                />
                <span className="w-8 text-right font-mono text-[10.5px] text-foreground">{progress}%</span>
                <button
                  onClick={saveProgress}
                  disabled={busy}
                  className="inline-flex items-center gap-1 rounded-[3px] border border-border px-2 py-1 text-[10.5px] text-foreground hover:bg-muted disabled:opacity-40"
                >
                  {busy ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : null} Save
                </button>
              </div>
            )}
          </div>

          <div className="mt-3 space-y-1 border-t border-border pt-2">
            {task.policy_title || task.policy_code ? (
              <Link to="/policies" className="flex items-center gap-1 text-[10.5px] text-primary hover:underline">
                Policy · {task.policy_code || task.policy_title} <ArrowUpRight className="h-2.5 w-2.5" />
              </Link>
            ) : (
              <p className="text-[10.5px] text-muted-foreground">No policy linked.</p>
            )}
            {task.evidence_title ? (
              <Link to="/evidence-coverage" className="flex items-center gap-1 text-[10.5px] text-primary hover:underline">
                Evidence · {task.evidence_title} <ArrowUpRight className="h-2.5 w-2.5" />
              </Link>
            ) : (
              <p className="text-[10.5px] text-muted-foreground">No evidence linked.</p>
            )}
          </div>

          <div className="mt-3 flex items-center gap-2">
            {task.status !== 'done' ? (
              <button
                onClick={() => patch({ status: 'done', progress: 100, completed_date: isoDate() })}
                disabled={busy}
                className="rounded-[3px] border border-border px-2 py-1 text-[10.5px] text-foreground hover:bg-muted disabled:opacity-40"
              >
                Mark done
              </button>
            ) : (
              <button
                onClick={() => patch({ status: 'in_progress' })}
                disabled={busy}
                className="rounded-[3px] border border-border px-2 py-1 text-[10.5px] text-foreground hover:bg-muted disabled:opacity-40"
              >
                Reopen
              </button>
            )}
            <Link to="/alerts" className="ml-auto inline-flex items-center gap-1 text-[10.5px] text-muted-foreground hover:text-foreground">
              Task queue <ArrowUpRight className="h-2.5 w-2.5" />
            </Link>
          </div>
        </>
      )}

      {calendarNote && (
        <p
          className={`mt-3 rounded-[3px] px-2 py-1.5 text-[10.5px] leading-snug ${
            calendarNote.tone === 'ok' ? 'bg-[#ECFDF3] text-[#067647]' : 'bg-[#FDF3E7] text-[#8A4B12]'
          }`}
        >
          {calendarNote.text}
          {calendarNote.needsConnect && (
            <Link to="/calendar-sync" className="ml-1 underline">
              Connect Google Calendar
            </Link>
          )}
        </p>
      )}

      <AssignRemediationDialog
        open={open}
        onOpenChange={setOpen}
        system={system}
        policies={policies}
        evidence={evidence}
        onCreate={create}
        busy={busy}
      />
    </section>
  );
}