import { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import EvaluateForm from '@/components/governance/EvaluateForm';
import DecisionLog from '@/components/governance/DecisionLog';
import PassportsPolicies from '@/components/governance/PassportsPolicies';
import RiskScorecardTab from '@/components/governance/RiskScorecardTab';
import AlertsTrendsTab from '@/components/governance/AlertsTrendsTab';
import AgentPerformanceTab from '@/components/governance/AgentPerformanceTab';
import RuntimeKeysTab from '@/components/governance/RuntimeKeysTab';
import { useAuth } from '@/lib/AuthContext';

const page = (r) => (Array.isArray(r) ? r : r.items || []);

export default function RuntimeGovernance() {
  const [agents, setAgents] = useState(null);
  const [policies, setPolicies] = useState([]);
  const [records, setRecords] = useState([]);
  const isAdmin = useAuth().user?.role === 'admin';

  const load = useCallback(async () => {
    const [a, p, r] = await Promise.all([
      base44.entities.ShieldAgent.filter({ is_active: true }),
      base44.entities.ShieldPolicy.filter({}, { sort: '-priority', limit: 100 }),
      base44.entities.ActionRecord.list('-created_date', 100),
    ]);
    setAgents(page(a));
    setPolicies(page(p));
    setRecords(page(r));
  }, []);

  useEffect(() => { load(); }, [load]);

  if (!agents) return <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" />;

  const pending = records.filter((r) => r.status === 'pending_approval').length;

  return (
    <div>
      <PageHeader
        eyebrow="Runtime governance"
        title="Agent action governance"
        description="Every proposed agent action is checked against the agent's passport and active policies. Verdicts are allow, approval required or blocked, each with a full reasoning trace."
      />
      <Tabs defaultValue="evaluate">
        <TabsList>
          <TabsTrigger value="evaluate">Evaluate action</TabsTrigger>
          <TabsTrigger value="log">Decision log{pending ? ` (${pending} pending)` : ''}</TabsTrigger>
          <TabsTrigger value="passports">Passports & policies</TabsTrigger>
          <TabsTrigger value="scorecard">Risk scorecard</TabsTrigger>
          <TabsTrigger value="alerts">Alerts & trends</TabsTrigger>
          <TabsTrigger value="performance">Agent performance</TabsTrigger>
          {isAdmin && <TabsTrigger value="keys">Runtime keys</TabsTrigger>}
        </TabsList>
        {isAdmin && (
          <TabsContent value="keys" className="mt-5">
            <RuntimeKeysTab agents={agents} />
          </TabsContent>
        )}
        <TabsContent value="scorecard" className="mt-5">
          <RiskScorecardTab agents={agents} policies={policies} records={records} />
        </TabsContent>
        <TabsContent value="alerts" className="mt-5">
          <AlertsTrendsTab agents={agents} records={records} />
        </TabsContent>
        <TabsContent value="performance" className="mt-5">
          <AgentPerformanceTab agents={agents} records={records} />
        </TabsContent>
        <TabsContent value="evaluate" className="mt-5">
          <EvaluateForm agents={agents} onDone={load} />
        </TabsContent>
        <TabsContent value="log" className="mt-5">
          <DecisionLog records={records} onChanged={load} />
        </TabsContent>
        <TabsContent value="passports" className="mt-5">
          <PassportsPolicies agents={agents} policies={policies} />
        </TabsContent>
      </Tabs>
    </div>
  );
}