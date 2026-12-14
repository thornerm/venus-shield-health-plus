const FIELD = 'rounded-lg border border-border bg-card px-2.5 py-1.5 text-[12.5px] outline-none focus:border-primary';

export default function ActivityFilterBar({ filters, setFilters, agents }) {
  const set = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="mb-3 flex flex-wrap gap-2">
      <input
        value={filters.q}
        onChange={set('q')}
        placeholder="Search action, target or agent"
        className={`${FIELD} w-full sm:w-64`}
      />
      <select value={filters.agent_id} onChange={set('agent_id')} className={FIELD}>
        <option value="all">All agents</option>
        {agents.map((a) => (
          <option key={a.id} value={a.agent_id}>{a.name}</option>
        ))}
      </select>
      <select value={filters.decision} onChange={set('decision')} className={FIELD}>
        <option value="all">All verdicts</option>
        <option value="allow">Allowed</option>
        <option value="approval_required">Held for approval</option>
        <option value="blocked">Blocked</option>
      </select>
      <select value={filters.source} onChange={set('source')} className={FIELD}>
        <option value="all">All sources</option>
        <option value="runtime">Runtime</option>
        <option value="sdk">SDK</option>
        <option value="mcp-proxy">MCP proxy</option>
        <option value="orchestrator">Orchestrator</option>
        <option value="ui">Console</option>
      </select>
    </div>
  );
}