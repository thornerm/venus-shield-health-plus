import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import StatusPill from '@/components/StatusPill';

export default function EngagementTracker() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.entities.EvidenceAccessLog.filter({ source: 'vendor_portal' }, { sort: '-created_date', limit: 100 }).then((page) => {
      setLogs(page.items);
      setLoading(false);
    });
  }, []);

  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="border-b border-border px-4 py-3">
        <h2 className="font-heading text-[14px] font-semibold text-foreground">Engagement tracker</h2>
        <p className="text-[11px] text-muted-foreground">Latest 100 file views and downloads in the vendor portal. Visible to admins only.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              {['Timestamp', 'User', 'Action', 'File accessed'].map((h) => <th key={h} className="px-3 py-2.5 font-medium">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={4} className="px-3 py-6 text-center text-[12px] text-muted-foreground">Loading…</td></tr>}
            {!loading && logs.length === 0 && <tr><td colSpan={4} className="px-3 py-6 text-center text-[12px] text-muted-foreground">No file activity yet.</td></tr>}
            {logs.map((l) => (
              <tr key={l.id} className="border-b border-border last:border-0">
                <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-muted-foreground">{new Date(l.created_date).toLocaleString()}</td>
                <td className="px-3 py-2.5"><p className="text-[12px] text-foreground">{l.accessor_name}</p><p className="text-[10.5px] text-muted-foreground">{l.accessor_email}</p></td>
                <td className="px-3 py-2.5"><StatusPill tone={l.action === 'download' ? 'warning' : 'info'}>{l.action}</StatusPill></td>
                <td className="px-3 py-2.5"><p className="text-[12px] text-foreground">{l.evidence_title}</p><p className="text-[10.5px] text-muted-foreground">{l.vendor_name || ''}</p></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}