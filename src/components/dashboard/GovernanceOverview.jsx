import { Link } from 'react-router-dom';
import useGovernanceOverview from '@/components/dashboard/useGovernanceOverview';
import GovernanceScorecard from '@/components/dashboard/GovernanceScorecard';
import GovernanceTrend from '@/components/dashboard/GovernanceTrend';
import GovernancePerformance from '@/components/dashboard/GovernancePerformance';

export default function GovernanceOverview() {
  const { data, isLoading, isError } = useGovernanceOverview();
  return (
    <section className="mb-6 space-y-4">
      <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Runtime governance overview</h2><Link to="/runtime-governance" className="text-xs font-medium text-primary underline">View governance</Link></div>
      {isLoading ? <p className="text-sm text-muted-foreground">Loading governance analytics…</p> : isError ? <p className="text-sm text-destructive">Governance analytics could not be loaded.</p> : <>
        {data.truncated && <p className="text-sm text-destructive">Some analytics groups could not be included because the result limit was reached.</p>}
        <div className="grid gap-4 lg:grid-cols-2"><GovernanceScorecard data={data} /><GovernanceTrend days={data.days} /></div>
        <GovernancePerformance agents={data.agents} />
      </>}
    </section>
  );
}