import { useEffect, useMemo, useState } from 'react';
import { FileDown } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import ScoreCard from '@/components/compliance/ScoreCard';
import ControlTable from '@/components/compliance/ControlTable';
import Recommendations from '@/components/compliance/Recommendations';
import { loadControls, summarize, reportHtml, reportRows } from '@/lib/compliance';
import { downloadDoc, downloadCsv, isoDate } from '@/lib/format';

export default function Compliance() {
  const isAdmin = useAuth().user?.role === 'admin';
  const [controls, setControls] = useState(null);

  useEffect(() => {
    if (isAdmin) loadControls().then(setControls);
  }, [isAdmin]);

  const summary = useMemo(() => (controls ? summarize(controls) : null), [controls]);

  if (!isAdmin) return <div className="py-20 text-center text-[13px] text-muted-foreground">The compliance dashboard is available to admins only.</div>;
  if (!controls) return <div className="py-20 text-center text-[12px] text-muted-foreground">Checking compliance controls…</div>;

  const count = (status) => controls.filter((c) => c.status === status).length;
  const btn = 'inline-flex items-center gap-2 rounded-[3px] px-3.5 py-2 text-[12.5px] font-medium';

  return (
    <div>
      <PageHeader
        eyebrow="Regulatory compliance"
        title="Compliance dashboard"
        description="Adherence to each regulatory control, measured from the records in this workspace. It is a readiness measure, not a legal determination of compliance."
        actions={
          <>
            <button onClick={() => downloadCsv(reportRows(controls), `compliance-report-${isoDate()}.csv`)} className={`${btn} border border-border bg-card text-foreground hover:bg-muted`}>
              <FileDown className="h-3.5 w-3.5" /> Export CSV
            </button>
            <button onClick={() => downloadDoc(`Compliance report ${isoDate()}`, reportHtml(controls, summary))} className={`${btn} bg-primary text-primary-foreground hover:opacity-90`}>
              <FileDown className="h-3.5 w-3.5" /> Generate report
            </button>
          </>
        }
      />
      <div className="mb-5 grid grid-cols-1 gap-3 lg:grid-cols-3">
        <ScoreCard summary={summary} totalControls={controls.length} />
        <div className="grid grid-cols-2 gap-3 lg:col-span-2">
          <StatCard label="Compliant" value={count('compliant')} tone="ok" hint="Controls fully met" />
          <StatCard label="Partially compliant" value={count('partial')} tone="warn" hint="70% or more met" />
          <StatCard label="Non-compliant" value={count('non_compliant')} tone="danger" hint="Under 70% met" />
          <StatCard label="Not assessed" value={count('not_assessed')} hint="No records to measure" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <div className="xl:col-span-3"><ControlTable controls={controls} /></div>
        <div className="xl:col-span-2"><Recommendations gaps={summary.gaps} unassessed={summary.unassessed} /></div>
      </div>
    </div>
  );
}