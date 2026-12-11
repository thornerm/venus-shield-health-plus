import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarClock, Loader2, RefreshCw } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';

// Keeps every open remediation task the signed-in person owns on their own calendar.
// Runs once when the page opens, so a task assigned elsewhere still lands as an event.
export default function TaskCalendarSyncCard({ tasks = [] }) {
  const [state, setState] = useState({ loading: true, connected: false });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const autoRan = useRef(false);

  const open = useMemo(() => tasks.filter((task) => task.status !== 'done' && task.due_date), [tasks]);

  const syncTasks = useCallback(async (silent) => {
    if (!silent) setBusy(true);
    setError('');
    try {
      const res = await base44.functions.invoke('calendarSync', { action: 'sync_tasks' });
      const data = res.data || {};
      setState({ loading: false, connected: Boolean(data.connected) });
      if (data.error) setError(data.error);
      else if (data.connected) setResult(data);
    } catch (e) {
      setState({ loading: false, connected: false });
      if (!silent) setError(e?.response?.data?.error || 'The calendar did not accept the sync.');
    } finally {
      if (!silent) setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (autoRan.current) return;
    autoRan.current = true;
    base44.auth.isAuthenticated().then((authed) => {
      if (authed) syncTasks(true);
      else setState({ loading: false, connected: false });
    });
  }, [syncTasks]);

  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 text-[13px] font-medium text-foreground">
        <CalendarClock className="h-3.5 w-3.5 text-muted-foreground" /> Assigned tasks
      </h2>

      {state.loading && (
        <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
          <Loader2 className="h-3 w-3 animate-spin" /> Syncing your tasks…
        </p>
      )}

      {!state.loading && !state.connected && (
        <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
          Connect your Google Calendar above and every open task assigned to you is added as an all-day event on its due
          date.
        </p>
      )}

      {!state.loading && state.connected && (
        <>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
            {open.length} open task{open.length === 1 ? '' : 's'} on the schedule, kept on your calendar automatically
            each time this page opens.
          </p>
          <Button
            size="sm"
            className="mt-3 h-8 w-full text-[11.5px]"
            onClick={() => syncTasks(false)}
            disabled={busy}
          >
            {busy ? (
              <Loader2 className="mr-1.5 h-3 w-3 animate-spin" />
            ) : (
              <RefreshCw className="mr-1.5 h-3 w-3" />
            )}
            Sync again
          </Button>
        </>
      )}

      {result && (
        <p className="mt-2 rounded-[3px] bg-muted px-2 py-1.5 text-[10.5px] leading-snug text-foreground">
          {result.created} added, {result.updated} updated, {result.unchanged} already current
          {result.failed ? `, ${result.failed} refused` : ''}.
        </p>
      )}
      {error && <p className="mt-2 text-[10.5px] leading-snug text-[hsl(var(--theme-destructive-text-1))]">{error}</p>}
    </section>
  );
}