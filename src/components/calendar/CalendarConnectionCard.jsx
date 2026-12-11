import { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarCheck, CalendarPlus, Loader2, Unplug } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';

const CONNECTOR_ID = '6b1842845bd854cf4d906c6b';

export default function CalendarConnectionCard({ deadlines = [] }) {
  const [state, setState] = useState({ loading: true, connected: false, calendar: null, setupPending: false });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const pollRef = useRef(null);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await base44.functions.invoke('calendarSync', { action: 'status' });
      const data = res.data || {};
      setState({
        loading: false,
        connected: Boolean(data.connected),
        calendar: data.calendar || null,
        setupPending: Boolean(data.setup_pending),
      });
    } catch {
      setState({ loading: false, connected: false, calendar: null, setupPending: false });
    }
  }, []);

  useEffect(() => {
    base44.auth.isAuthenticated().then((authed) => {
      if (authed) fetchStatus();
      else setState({ loading: false, connected: false, calendar: null, setupPending: false });
    });
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [fetchStatus]);

  const handleConnect = async () => {
    setError('');
    setResult(null);
    setBusy(true);
    try {
      const url = await base44.connectors.connectAppUser(CONNECTOR_ID);
      const popup = window.open(url, '_blank');
      pollRef.current = setInterval(() => {
        if (!popup || popup.closed) {
          clearInterval(pollRef.current);
          pollRef.current = null;
          setBusy(false);
          fetchStatus();
        }
      }, 500);
    } catch (e) {
      setError(e?.message || 'Could not open the Google sign-in.');
      setBusy(false);
    }
  };

  const handleDisconnect = async () => {
    setError('');
    setResult(null);
    setBusy(true);
    try {
      await base44.connectors.disconnectAppUser(CONNECTOR_ID);
      setState({ loading: false, connected: false, calendar: null, setupPending: false });
    } catch {
      setError('Could not disconnect Google Calendar.');
    } finally {
      setBusy(false);
    }
  };

  const handleSync = async () => {
    setError('');
    setResult(null);
    setBusy(true);
    try {
      const payload = deadlines.map((item) => ({
        key: item.key,
        title: item.title,
        date: item.date,
        detail: item.detail,
      }));
      const res = await base44.functions.invoke('calendarSync', { action: 'sync', deadlines: payload });
      const data = res.data || {};
      if (data.error) setError(data.error);
      else setResult(data);
    } catch (e) {
      setError(e?.response?.data?.error || 'The calendar refused the sync. Reconnect Google Calendar and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 text-[13px] font-medium text-foreground">
        <CalendarPlus className="h-3.5 w-3.5 text-muted-foreground" /> Google Calendar
      </h2>

      {state.loading && (
        <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
          <Loader2 className="h-3 w-3 animate-spin" /> Checking your connection…
        </p>
      )}

      {!state.loading && state.setupPending && (
        <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
          The calendar connection is waiting for approval. Once it is approved, each person can connect their own Google
          Calendar from here.
        </p>
      )}

      {!state.loading && !state.setupPending && !state.connected && (
        <>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
            Connect your own Google Calendar and this schedule becomes all-day events on the calendar you already check.
          </p>
          <Button size="sm" className="mt-3 h-8 w-full text-[11.5px]" onClick={handleConnect} disabled={busy}>
            {busy ? <Loader2 className="mr-1.5 h-3 w-3 animate-spin" /> : null}
            Connect Google Calendar
          </Button>
        </>
      )}

      {!state.loading && state.connected && (
        <>
          <p className="mt-1 flex items-center gap-1.5 text-[11.5px] text-[hsl(var(--theme-primary-text-1))]">
            <CalendarCheck className="h-3.5 w-3.5" /> Connected to {state.calendar?.summary || 'your primary calendar'}
          </p>
          <Button
            size="sm"
            className="mt-3 h-8 w-full text-[11.5px]"
            onClick={handleSync}
            disabled={busy || !deadlines.length}
          >
            {busy ? <Loader2 className="mr-1.5 h-3 w-3 animate-spin" /> : null}
            Sync {deadlines.length} deadline{deadlines.length === 1 ? '' : 's'}
          </Button>
          <button
            onClick={handleDisconnect}
            disabled={busy}
            className="mt-2 flex w-full items-center justify-center gap-1 text-[10.5px] text-muted-foreground hover:text-foreground"
          >
            <Unplug className="h-2.5 w-2.5" /> Disconnect
          </button>
        </>
      )}

      {result && (
        <p className="mt-2 rounded-[3px] bg-muted px-2 py-1.5 text-[10.5px] leading-snug text-foreground">
          {result.created} added, {result.updated} updated, {result.unchanged} already current
          {result.failed ? `, ${result.failed} refused` : ''}.
        </p>
      )}
      {error && <p className="mt-2 text-[10.5px] leading-snug text-[hsl(var(--theme-destructive-text-1))]">{error}</p>}

      <ul className="mt-3 space-y-1.5 border-t border-border pt-3">
        {[
          'A newly assigned remediation task is added the moment you assign it.',
          'One all-day event per deadline, titled with the evidence or task.',
          'Existing events are updated in place, never duplicated.',
          'Nothing is ever deleted from your calendar.',
        ].map((line) => (
          <li key={line} className="flex gap-2 text-[11px] leading-snug text-muted-foreground">
            <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-primary" />
            {line}
          </li>
        ))}
      </ul>
    </section>
  );
}