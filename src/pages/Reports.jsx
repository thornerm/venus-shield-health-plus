import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import BottleneckChart from '@/components/reports/BottleneckChart';
import { CATEGORY_LABEL } from '@/lib/constants';

const STATUSES = ['needs_evidence', 'needs_input', 'unmatched'];
const rowsOf = (r) => r?.rows || [];
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const days = (a, b) => Math.max(0, Math.round((new Date(b) - new Date(a)) / 86400000));

export default function Reports() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    (async () => {
      const [vendors, evTotal, evVerified, qAll, qs, ...qStatus] = await Promise.all([
        base44.entities.Vendor.list('-created_date', 500),
        base44.entities.EvidenceItem.aggregate({ query: { vendor_id: { $exists: true } }, groupBy: 'vendor_id' }),
        base44.entities.EvidenceItem.aggregate({ query: { review_status: 'verified', vendor_id: { $exists: true } }, groupBy: 'vendor_id' }),
        base44.entities.QuestionItem.aggregate({ query: {}, groupBy: 'category' }),
        base44.entities.Questionnaire.list('-created_date', 200),
        ...STATUSES.map((s) => base44.entities.QuestionItem.aggregate({ query: { status: s }, groupBy: 'category' })),
      ]);
      setData({ vendors: vendors.items || vendors, evTotal, evVerified, qAll, qs: qs.items || qs, qStatus });
      setLoading(false);
    })();
  }, []);

  const view = useMemo(() => {
    if (!data) return null;
    const vendorCat = {};
    data.vendors.forEach((v) => { vendorCat[v.id] = v.category || 'other'; });
    const verified = Object.fromEntries(rowsOf(data.evVerified).map((r) => [r.vendor_id, r.count]));
    const cats = {};
    rowsOf(data.evTotal).forEach((r) => {
      const c = vendorCat[r.vendor_id] || 'other';
      cats[c] = cats[c] || { total: 0, ok: 0 };
      cats[c].total += r.count;
      cats[c].ok += verified[r.vendor_id] || 0;
    });
    const vendorRows = Object.entries(cats).map(([c, v]) => ({ category: c, ...v, rate: pct(v.ok, v.total) })).sort((a, b) => a.rate - b.rate);
    const totals = Object.values(cats).reduce((s, v) => ({ total: s.total + v.total, ok: s.ok + v.ok }), { total: 0, ok: 0 });

    const bn = {};
    rowsOf(data.qAll).forEach((r) => { bn[r.category] = { label: CATEGORY_LABEL?.[r.category] || r.category, total: r.count, needs_evidence: 0, needs_input: 0, unmatched: 0 }; });
    STATUSES.forEach((s, i) => rowsOf(data.qStatus[i]).forEach((r) => {
      bn[r.category] = bn[r.category] || { label: CATEGORY_LABEL?.[r.category] || r.category, total: 0, needs_evidence: 0, needs_input: 0, unmatched: 0 };
      bn[r.category][s] = r.count;
    }));
    const bottlenecks = Object.values(bn)
      .map((b) => ({ ...b, stuck: b.needs_evidence + b.needs_input + b.unmatched }))
      .sort((a, b) => b.stuck - a.stuck);

    const done = data.qs.filter((q) => q.submitted_date && q.received_date).map((q) => ({ ...q, d: days(q.received_date, q.submitted_date) }));
    const avg = done.length ? (done.reduce((s, q) => s + q.d, 0) / done.length).toFixed(1) : '—';
    return { vendorRows, totals, bottlenecks, done, avg };
  }, [data]);

  if (loading) return <div className="py-20 text-center text-[12px] text-muted-foreground">Loading reports…</div>;
  const { vendorRows, totals, bottlenecks, done, avg } = view;
  const th = 'px-3 py-2.5 font-medium';

  return (
    <div>
      <PageHeader eyebrow="Reporting" title="Reports" description="Vendor evidence success, questionnaire turnaround and the categories where work gets stuck." />
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Vendor success rate" value={pct(totals.ok, totals.total)} suffix="%" hint="Evidence verified / submitted" />
        <StatCard label="Avg completion time" value={avg} suffix="days" hint="Received to submitted" />
        <StatCard label="Questionnaires done" value={done.length} />
        <StatCard label="Top bottleneck" value={bottlenecks[0]?.label || '—'} tone="warn" hint={bottlenecks[0] ? `${bottlenecks[0].stuck} open questions` : ''} />
      </div>

      <section className="mb-5 rounded-lg border border-border bg-card p-4">
        <h2 className="mb-1 text-[13px] font-medium">Bottlenecks by question category</h2>
        <p className="mb-3 text-[11.5px] text-muted-foreground">Questions not yet answered, split by what is blocking them.</p>
        {bottlenecks.length ? <BottleneckChart data={bottlenecks} /> : <p className="py-6 text-center text-[12px] text-muted-foreground">No question data yet.</p>}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="overflow-x-auto rounded-lg border border-border bg-card">
          <h2 className="border-b border-border px-4 py-3 text-[13px] font-medium">Vendor success by category</h2>
          <table className="w-full text-left text-[12px]">
            <thead><tr className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground"><th className={th}>Category</th><th className={th}>Verified</th><th className={th}>Submitted</th><th className={th}>Rate</th></tr></thead>
            <tbody>
              {vendorRows.length === 0 && <tr><td colSpan={4} className="px-3 py-6 text-center text-muted-foreground">No vendor evidence yet.</td></tr>}
              {vendorRows.map((r) => (
                <tr key={r.category} className="border-t border-border">
                  <td className="px-3 py-2.5 capitalize">{r.category.replace('_', ' ')}</td>
                  <td className="px-3 py-2.5 font-mono">{r.ok}</td>
                  <td className="px-3 py-2.5 font-mono">{r.total}</td>
                  <td className={`px-3 py-2.5 font-mono ${r.rate < 50 ? 'text-[#B42318]' : r.rate < 80 ? 'text-[#B54708]' : 'text-[#067647]'}`}>{r.rate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="overflow-x-auto rounded-lg border border-border bg-card">
          <h2 className="border-b border-border px-4 py-3 text-[13px] font-medium">Questionnaire completion times</h2>
          <table className="w-full text-left text-[12px]">
            <thead><tr className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground"><th className={th}>Questionnaire</th><th className={th}>Hospital</th><th className={th}>Days</th></tr></thead>
            <tbody>
              {done.length === 0 && <tr><td colSpan={3} className="px-3 py-6 text-center text-muted-foreground">No submitted questionnaires yet.</td></tr>}
              {done.map((q) => (
                <tr key={q.id} className="border-t border-border">
                  <td className="px-3 py-2.5">{q.title}</td>
                  <td className="px-3 py-2.5 text-muted-foreground">{q.hospital_name}</td>
                  <td className="px-3 py-2.5 font-mono">{q.d}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}