import { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import ActivityFeedItem from '@/components/activity/ActivityFeedItem';
import ActivityFilterBar from '@/components/activity/ActivityFilterBar';

const PAGE_SIZE = 30;
const page = (r) => (Array.isArray(r) ? r : r.items || []);

export default function AgentActivity() {
  const [filters, setFilters] = useState({ q: '', agent_id: 'all', decision: 'all', source: 'all' });
  const [records, setRecords] = useState(null);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [agents, setAgents] = useState([]);
  const [counts, setCounts] = useState(null);

  const baseQuery = useMemo(() => {
    const q = {};
    if (filters.agent_id !== 'all') q.agent_id = filters.agent_id;
    if (filters.source !== 'all') q.source = filters.source;
    const term = filters.q.trim();
    if (term) {
      q.$or = [
        { action_type: { $regex: term, $options: 'i' } },
        { target_system: { $regex: term, $options: 'i' } },
        { agent_name: { $regex: term, $options: 'i' } },
      ];
    }
    return q;
  }, [filters.agent_id, filters.source, filters.q]);

  const query = useMemo(
    () => (filters.decision === 'all' ? baseQuery : { ...baseQuery, decision: filters.decision }),
    [baseQuery, filters.decision]
  );

  useEffect(() => {
    base44.entities.ShieldAgent.list('-created_date', 200).then((r) => setAgents(page(r)));
  }, []);

  const load = useCallback(async () => {
    setRecords(null);
    const p = await base44.entities.ActionRecord.filter(query, { sort: '-created_date', limit: PAGE_SIZE });
    setRecords(page(p));
    setCursor(p.next_cursor || null);
    setHasMore(!!p.has_more);
  }, [query]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const statQuery = { ...baseQuery };
    Promise.all([
      base44.entities.ActionRecord.count(statQuery),
      base44.entities.ActionRecord.count({ ...statQuery, decision: 'allow' }),
      base44.entities.ActionRecord.count({ ...statQuery, decision: 'approval_required' }),
      base44.entities.ActionRecord.count({ ...statQuery, decision: 'blocked' }),
    ]).then(([total, allow, held, blocked]) => setCounts({ total, allow, held, blocked }));
  }, [baseQuery]);

  useEffect(() => {
    const term = filters.q.trim().toLowerCase();
    const matches = (r) =>
      (filters.agent_id === 'all' || r.agent_id === filters.agent_id) &&
      (filters.decision === 'all' || r.decision === filters.decision) &&
      (filters.source === 'all' || r.source === filters.source) &&
      (!term || [r.action_type, r.target_system, r.agent_name].some((v) => (v || '').toLowerCase().includes(term)));

    const unsubscribe = base44.entities.ActionRecord.subscribe((event) => {
      if (event.type !== 'create' || !event.data || !matches(event.data)) return;
      setRecords((prev) => (prev ? [event.data, ...prev] : prev));
    });
    return unsubscribe;
  }, [filters]);

  const loadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    const p = await base44.entities.ActionRecord.filter(query, { sort: '-created_date', limit: PAGE_SIZE, cursor });
    setRecords((prev) => [...(prev || []), ...page(p)]);
    setCursor(p.next_cursor || null);
    setHasMore(!!p.has_more);
    setLoadingMore(false);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Runtime governance"
        title="Agent activity"
        description="Every action an agent takes, whether it was gated before it ran or reported after. Newest first, updated live."
      />

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Actions logged" value={counts ? counts.total : '—'} />
        <StatCard label="Allowed" value={counts ? counts.allow : '—'} tone="ok" />
        <StatCard label="Held for approval" value={counts ? counts.held : '—'} tone="warn" />
        <StatCard label="Blocked" value={counts ? counts.blocked : '—'} tone="danger" />
      </div>

      <ActivityFilterBar filters={filters} setFilters={setFilters} agents={agents} />

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        {!records && <p className="px-3 py-8 text-center text-[12px] text-muted-foreground">Loading activity…</p>}
        {records && records.length === 0 && (
          <p className="px-3 py-8 text-center text-[12px] text-muted-foreground">No agent actions match these filters yet.</p>
        )}
        {records && records.map((r) => <ActivityFeedItem key={r.id} record={r} />)}
      </div>

      {hasMore && (
        <div className="mt-3 flex justify-center">
          <button
            onClick={loadMore}
            disabled={loadingMore}
            className="rounded-lg border border-border bg-card px-3 py-1.5 text-[12px] font-medium disabled:opacity-40"
          >
            {loadingMore ? 'Loading…' : 'Load more'}
          </button>
        </div>
      )}

      <p className="mt-5 text-[11.5px] leading-relaxed text-muted-foreground">
        Actions arrive automatically. Agents that call <span className="font-mono text-[11px]">/functions/enforce</span> before acting
        are logged with their verdict, and agents that cannot be gated call{' '}
        <span className="font-mono text-[11px]">/functions/reportAgentAction</span> after they run, using the same runtime key.
      </p>
    </div>
  );
}