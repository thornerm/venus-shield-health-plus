import { Link } from 'react-router-dom';
import { RefreshCw, Plug, AlertTriangle } from 'lucide-react';
import StatusPill from '@/components/StatusPill';
import { fmtDateTime, daysSince } from '@/lib/format';
import { PLATFORM_LABEL } from '@/lib/constants';

export default function ConnectorStrip({ connectors, onSync, syncing }) {
  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Plug className="h-3.5 w-3.5 text-muted-foreground" />
          <h2 className="text-[12px] font-medium text-foreground">Read-only connectors</h2>
          <span className="text-[11px] text-muted-foreground">under 15 min setup · no write scopes</span>
        </div>
        <button
          onClick={onSync}
          disabled={syncing}
          className="inline-flex items-center gap-1.5 rounded-[3px] border border-border px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} /> {syncing ? 'Syncing' : 'Sync now'}
        </button>
      </div>
      <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4">
        {connectors.map((c) => {
          const stale = daysSince(c.stale_since || c.last_sync_at);
          return (
            <div key={c.id} className="px-4 py-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[12px] font-medium leading-tight text-foreground">{c.name}</p>
                <StatusPill tone={c.status === 'connected' ? 'ok' : 'warning'}>{c.status}</StatusPill>
              </div>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                {PLATFORM_LABEL[c.platform] || c.platform} · {c.agents_found} found
              </p>
              <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">{c.capability_note}</p>
              <p className="mt-1.5 text-[10.5px] text-muted-foreground">
                {c.status === 'stale' ? (
                  <span className="inline-flex items-center gap-1 text-[hsl(var(--theme-foreground-text-1))]">
                    <AlertTriangle className="h-3 w-3" /> stale since {fmtDateTime(c.stale_since)}
                  </span>
                ) : (
                  <>Last sync {stale === 0 ? 'today' : `${stale}d ago`}</>
                )}
              </p>
            </div>
          );
        })}
        {!connectors.length && (
          <div className="px-4 py-4 text-[12px] text-muted-foreground">
            No connectors yet. <Link to="/retainer" className="underline">Start with the CSV register</Link>.
          </div>
        )}
      </div>
    </section>
  );
}