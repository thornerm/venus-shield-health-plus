import { useCallback, useEffect, useState } from 'react';
import { Sheet, RefreshCw, Unplug } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import PageHeader from '@/components/PageHeader';
import StatusPill from '@/components/StatusPill';
import { extractSpreadsheetId } from '@/lib/sheetsSync';

const CONNECTOR_ID = '6a23a8139f9ee5271da5cabd';
const input = 'w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-[12.5px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/15';
const btn = 'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium disabled:opacity-40';

export default function SheetsSync() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [sheetName, setSheetName] = useState('');
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);

  const check = useCallback(async (spreadsheetId) => {
    try {
      const res = await base44.functions.invoke('syncToSheet', { action: 'check', spreadsheetId });
      setConnected(true);
      setSheetName(res.data.title || '');
    } catch (e) {
      setConnected(false);
      setSheetName('');
    }
  }, []);

  useEffect(() => {
    (async () => {
      const me = await base44.auth.me();
      setLink(me.sheets_spreadsheet_id || '');
      await check(me.sheets_spreadsheet_id);
      setLoading(false);
    })();
  }, [check]);

  const connect = async () => {
    const url = await base44.connectors.connectAppUser(CONNECTOR_ID);
    const popup = window.open(url, '_blank');
    const timer = setInterval(() => {
      if (!popup || popup.closed) {
        clearInterval(timer);
        check(extractSpreadsheetId(link));
      }
    }, 500);
  };

  const disconnect = async () => {
    await base44.connectors.disconnectAppUser(CONNECTOR_ID);
    setConnected(false);
    setSheetName('');
  };

  const saveSheet = async () => {
    setBusy(true);
    const id = extractSpreadsheetId(link);
    try {
      const res = await base44.functions.invoke('syncToSheet', { action: 'check', spreadsheetId: id });
      await base44.auth.updateMe({ sheets_spreadsheet_id: id });
      setLink(id);
      setSheetName(res.data.title || '');
      toast({ title: 'Spreadsheet saved', description: res.data.title });
    } catch (e) {
      toast({ title: 'Could not open that spreadsheet', description: 'Check the link and that your Google account can edit it.', variant: 'destructive' });
    }
    setBusy(false);
  };

  const syncAll = async () => {
    setBusy(true);
    try {
      const res = await base44.functions.invoke('syncToSheet', { action: 'sync_all', spreadsheetId: extractSpreadsheetId(link) });
      const c = res.data.counts;
      toast({ title: 'Spreadsheet updated', description: `${c['Deal intake']} deal intakes, ${c['Questionnaires']} questionnaires.` });
    } catch (e) {
      toast({ title: 'Sync failed', description: 'Save a valid spreadsheet first.', variant: 'destructive' });
    }
    setBusy(false);
  };

  if (loading) return <div className="py-20 text-center text-[12px] text-muted-foreground">Loading…</div>;

  return (
    <div>
      <PageHeader
        eyebrow="Integrations"
        title="Google Sheets tracker"
        description="Deal intake and questionnaire statuses are pushed to your spreadsheet whenever they change in the app. Each person connects their own Google account."
      />
      <div className="max-w-2xl space-y-4">
        <section className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-[13px] font-medium"><Sheet className="h-3.5 w-3.5 text-muted-foreground" /> Google account</h2>
            <StatusPill tone={connected ? 'ok' : 'warning'}>{connected ? 'connected' : 'not connected'}</StatusPill>
          </div>
          <div className="mt-3">
            {connected ? (
              <button onClick={disconnect} className={`${btn} border border-border`}><Unplug className="h-3.5 w-3.5" /> Disconnect</button>
            ) : (
              <button onClick={connect} className={`${btn} bg-primary text-primary-foreground`}>Connect Google Sheets</button>
            )}
          </div>
        </section>

        <section className="rounded-lg border border-border bg-card p-4">
          <h2 className="text-[13px] font-medium">Tracker spreadsheet</h2>
          <p className="mt-1 text-[11.5px] text-muted-foreground">Paste the spreadsheet link. Tabs named "Deal intake" and "Questionnaires" are created if missing.</p>
          <input className={`${input} mt-3`} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://docs.google.com/spreadsheets/d/…" />
          {sheetName && <p className="mt-2 text-[11.5px] text-muted-foreground">Linked: {sheetName}</p>}
          <div className="mt-3 flex gap-2">
            <button onClick={saveSheet} disabled={busy || !connected || !link.trim()} className={`${btn} bg-primary text-primary-foreground`}>Save spreadsheet</button>
            <button onClick={syncAll} disabled={busy || !connected || !sheetName} className={`${btn} border border-border`}>
              <RefreshCw className="h-3.5 w-3.5" /> Sync everything now
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}