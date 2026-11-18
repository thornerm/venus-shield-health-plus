import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import StatusPill from '@/components/StatusPill';
import { downloadFile } from '@/lib/format';

const fmtTime = (iso) => new Date(iso).toLocaleString();

export default function AuditTrail() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [action, setAction] = useState('all');
  const [role, setRole] = useState('all');

  useEffect(() => {
    base44.entities.EvidenceAccessLog.list('-created_date', 500).then((r) => {
      setLogs(Array.isArray(r) ? r : r.items || []);
      setLoading(false);
    });
  }, []);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return logs.filter((l) =>
      (action === 'all' || l.action === action) &&
      (role === 'all' || l.accessor_role === role) &&
      (!s || [l.evidence_title, l.accessor_name, l.accessor_email, l.vendor_name].some((v) => (v || '').toLowerCase().includes(s))));
  }, [logs, q, action, role]);

  const exportCsv = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const head = ['When', 'Who', 'Email', 'Role', 'Action', 'Evidence', 'Type', 'Vendor', 'Source'];
    const lines = rows.map((l) => [fmtTime(l.created_date), l.accessor_name, l.accessor_email, l.accessor_role, l.action, l.evidence_title, l.evidence_type, l.vendor_name, l.source].map(esc).join(','));
    downloadFile([head.join(','), ...lines].join('\n'), 'evidence-access-log.csv');
  };

  const field = 'rounded-lg border border-border bg-white px-2.5 py-1.5 text-[12.5px] outline-none focus:border-primary';

  return (
    <div>
      <PageHeader
        eyebrow="Compliance"
        title="Audit trail"
        description="Every time a vendor or reviewer views or downloads an evidence file. Entries cannot be deleted."
        actions={
          <button onClick={exportCsv} disabled={!rows.length} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-[12px] font-medium disabled:opacity-40">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Total events" value={logs.length} />
        <StatCard label="Views" value={logs.filter((l) => l.action === 'view').length} />
        <StatCard label="Downloads" value={logs.filter((l) => l.action === 'download').length} />
        <StatCard label="Vendor accesses" value={logs.filter((l) => l.accessor_role === 'vendor').length} />
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search person, vendor or file" className={`${field} w-64`} />
        <select value={action} onChange={(e) => setAction(e.target.value)} className={field}>
          <option value="all">All actions</option><option value="view">Views</option><option value="download">Downloads</option>
        </select>
        <select value={role} onChange={(e) => setRole(e.target.value)} className={field}>
          <option value="all">All roles</option><option value="vendor">Vendors</option><option value="reviewer">Reviewers</option>
        </select>
      </div>
      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              {['When', 'Who', 'Role', 'Action', 'Evidence file', 'Vendor'].map((h) => <th key={h} className="px-3 py-2.5 font-medium">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-3 py-6 text-center text-[12px] text-muted-foreground">Loading…</td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-[12px] text-muted-foreground">No access events recorded yet.</td></tr>}
            {rows.map((l) => (
              <tr key={l.id} className="border-b border-border last:border-0">
                <td className="px-3 py-2.5 font-mono text-[11px] text-muted-foreground">{fmtTime(l.created_date)}</td>
                <td className="px-3 py-2.5"><p className="text-[12px] text-foreground">{l.accessor_name}</p><p className="text-[10.5px] text-muted-foreground">{l.accessor_email}</p></td>
                <td className="px-3 py-2.5 text-[11.5px] capitalize text-muted-foreground">{l.accessor_role}</td>
                <td className="px-3 py-2.5"><StatusPill tone={l.action === 'download' ? 'warning' : 'info'}>{l.action}</StatusPill></td>
                <td className="px-3 py-2.5"><p className="text-[12px] text-foreground">{l.evidence_title}</p><p className="text-[10.5px] text-muted-foreground">{(l.evidence_type || '').replace('_', ' ')}</p></td>
                <td className="px-3 py-2.5 text-[11.5px] text-muted-foreground">{l.vendor_name || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}