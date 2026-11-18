import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export default function useGovernanceOverview() {
  return useQuery({ queryKey: ['governance-overview'], queryFn: async () => {
    const agent = base44.entities.ShieldAgent;
    const action = base44.entities.ActionRecord;
    const start = new Date();
    start.setUTCHours(0, 0, 0, 0);
    start.setUTCDate(start.getUTCDate() - 13);
    const active = { is_active: true };
    const [total, owners, systems, prohibited, limits, autonomy, blockPolicies, pending, overdue, trend, performance] = await Promise.all([
      agent.count(active), agent.count({ ...active, owner_email: { $exists: true, $ne: '' } }),
      agent.count({ ...active, systems: { $exists: true, $ne: [] } }), agent.count({ ...active, prohibited_actions: { $exists: true, $ne: [] } }),
      agent.count({ ...active, financial_limit_mode: { $exists: true } }), agent.count({ ...active, autonomy_level: { $ne: 'full' } }),
      base44.entities.ShieldPolicy.count({ is_active: true, required_decision: 'blocked' }),
      action.count({ status: 'pending_approval' }), action.count({ status: 'pending_approval', approval_expires_at: { $exists: true, $lt: new Date().toISOString() } }),
      action.aggregate({ query: { created_date: { $gte: start.toISOString() } }, groupBy: 'decision', dateBucket: { field: 'created_date', unit: 'day' }, limit: 1000 }),
      action.aggregate({ groupBy: ['agent_id', 'agent_name', 'decision'], count: true, limit: 1000 }),
    ]);
    const pct = n => total ? Math.round(n * 100 / total) : 0;
    const controls = [ ['Named owner', pct(owners)], ['Restricted systems', pct(systems)], ['Prohibited actions defined', pct(prohibited)], ['Financial limit mode set', pct(limits)], ['Not fully autonomous', pct(autonomy)], ['Active blocking policy', blockPolicies ? 100 : 0], ['Approvals on time', pending ? Math.round((pending - overdue) * 100 / pending) : 100] ];
    const days = Array.from({ length: 14 }, (_, i) => {
      const day = new Date(start); day.setUTCDate(day.getUTCDate() + i);
      return { key: day.toISOString().slice(0, 10), day: day.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' }), blocked: 0, approval_required: 0, allow: 0 };
    });
    trend.rows.forEach(row => { const day = days.find(d => d.key === row.created_date?.slice(0, 10)); if (day && row.decision in day) day[row.decision] += row.count; });
    const grouped = {};
    performance.rows.forEach(row => {
      const id = row.agent_id || '(unknown)';
      const entry = grouped[id] ||= { id, name: row.agent_name || id, total: 0, blocked: 0, held: 0, allowed: 0 };
      entry.total += row.count;
      if (row.decision === 'blocked') entry.blocked += row.count;
      if (row.decision === 'approval_required') entry.held += row.count;
      if (row.decision === 'allow') entry.allowed += row.count;
    });
    return { total, controls, overall: Math.round(controls.reduce((sum, [, score]) => sum + score, 0) / controls.length), days, agents: Object.values(grouped).sort((a, b) => b.total - a.total), truncated: performance.truncated || trend.truncated };
  } });
}