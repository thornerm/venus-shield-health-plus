export const THREAT = {
  critical: { label: 'Critical', color: '#B42318', tint: '#FDF0EE' },
  elevated: { label: 'Elevated', color: '#8A4B12', tint: '#FDF3E7' },
  guarded: { label: 'Guarded', color: '#175CD3', tint: '#EFF4FF' },
  low: { label: 'Low', color: '#067647', tint: '#ECFDF3' },
};

const levelFor = (score) => (score >= 8 ? 'critical' : score >= 4 ? 'elevated' : score >= 1.5 ? 'guarded' : 'low');

export const THREAT_SCALE = [
  { key: 'critical', range: '8 +' },
  { key: 'elevated', range: '4 – 7.9' },
  { key: 'guarded', range: '1.5 – 3.9' },
  { key: 'low', range: '< 1.5' },
];

// Where an agent can act, weighted by what actually happened there: blocked actions,
// approvals still pending, policy gaps, full autonomy, live runtime keys and blast radius.
export function buildThreatModel({ agents = [], actions = [], bindings = [], keys = [] }) {
  const systems = new Map();
  const ensure = (name) => {
    const key = String(name || '').trim() || 'Unassigned system';
    if (!systems.has(key)) {
      systems.set(key, {
        id: key,
        name: key,
        agents: new Set(),
        blocked: 0,
        approval: 0,
        pending: 0,
        gaps: 0,
        fullAutonomy: 0,
        exposedKeys: 0,
        maxBlast: 0,
      });
    }
    return systems.get(key);
  };

  const gapAgentIds = new Set(bindings.filter((b) => b.status === 'gap').flatMap((b) => [b.agent_id, b.id]).filter(Boolean));
  const keyedAgentIds = new Set(keys.filter((k) => k.status === 'active').flatMap((k) => [k.agent_id]).filter(Boolean));

  const activeAgents = agents.filter((agent) => agent.is_active !== false);
  activeAgents.forEach((agent) => {
    const targets = (agent.systems || []).length ? agent.systems : ['Unassigned system'];
    const gap = gapAgentIds.has(agent.agent_id) || gapAgentIds.has(agent.id);
    const keyed = keyedAgentIds.has(agent.agent_id) || keyedAgentIds.has(agent.id);
    targets.forEach((target) => {
      const entry = ensure(target);
      entry.agents.add(agent.name || agent.agent_id);
      if (agent.autonomy_level === 'full') entry.fullAutonomy += 1;
      if (gap) entry.gaps += 1;
      if (keyed) entry.exposedKeys += 1;
    });
  });

  actions.forEach((action) => {
    const entry = ensure(action.target_system);
    if (action.decision === 'blocked') entry.blocked += 1;
    else if (action.decision === 'approval_required') entry.approval += 1;
    if (action.status === 'pending_approval') entry.pending += 1;
    entry.maxBlast = Math.max(entry.maxBlast, Number(action.blast_radius_score) || 0);
  });

  const rows = [...systems.values()]
    .map((entry) => {
      const score =
        entry.blocked * 3 +
        entry.pending * 2 +
        entry.approval * 1.5 +
        entry.gaps * 2 +
        entry.fullAutonomy * 1.5 +
        entry.exposedKeys +
        entry.maxBlast * 0.75;
      const rounded = Math.round(score * 10) / 10;
      return { ...entry, agents: [...entry.agents], score: rounded, level: levelFor(rounded) };
    })
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));

  return {
    systems: rows,
    totals: {
      systems: rows.length,
      critical: rows.filter((row) => row.level === 'critical').length,
      elevated: rows.filter((row) => row.level === 'elevated').length,
      agents: activeAgents.length,
      blocked: actions.filter((action) => action.decision === 'blocked').length,
      pending: actions.filter((action) => action.status === 'pending_approval').length,
    },
  };
}

export function layoutRing(systems, width = 900, height = 560) {
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) * 0.33;
  return systems.map((system, index) => {
    const angle = (index / Math.max(systems.length, 1)) * Math.PI * 2 - Math.PI / 2;
    return { ...system, angle, x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius };
  });
}

// Small deterministic force layout: enough to read a code graph, cheap enough for 150 nodes.
export function layoutForce(nodes, links, width = 900, height = 560, iterations = 120) {
  const count = nodes.length;
  if (!count) return [];
  const index = new Map(nodes.map((node, i) => [node.id, i]));
  const k = Math.sqrt((width * height) / count) * 0.55;
  const pos = nodes.map((node, i) => {
    const angle = (i / count) * Math.PI * 2;
    return {
      x: width / 2 + Math.cos(angle) * Math.min(width, height) * 0.3,
      y: height / 2 + Math.sin(angle) * Math.min(width, height) * 0.3,
    };
  });
  const edges = links
    .map((link) => [index.get(link.source), index.get(link.target)])
    .filter(([a, b]) => a !== undefined && b !== undefined);

  let temperature = width / 8;
  for (let step = 0; step < iterations; step += 1) {
    const disp = pos.map(() => ({ x: 0, y: 0 }));
    for (let i = 0; i < count; i += 1) {
      for (let j = i + 1; j < count; j += 1) {
        let dx = pos[i].x - pos[j].x;
        let dy = pos[i].y - pos[j].y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const force = (k * k) / dist;
        dx = (dx / dist) * force;
        dy = (dy / dist) * force;
        disp[i].x += dx;
        disp[i].y += dy;
        disp[j].x -= dx;
        disp[j].y -= dy;
      }
    }
    edges.forEach(([a, b]) => {
      let dx = pos[a].x - pos[b].x;
      let dy = pos[a].y - pos[b].y;
      const dist = Math.hypot(dx, dy) || 0.01;
      const force = (dist * dist) / k;
      dx = (dx / dist) * force;
      dy = (dy / dist) * force;
      disp[a].x -= dx;
      disp[a].y -= dy;
      disp[b].x += dx;
      disp[b].y += dy;
    });
    pos.forEach((point, i) => {
      const dist = Math.hypot(disp[i].x, disp[i].y) || 0.01;
      const limit = Math.min(dist, temperature);
      point.x = Math.max(26, Math.min(width - 26, point.x + (disp[i].x / dist) * limit));
      point.y = Math.max(26, Math.min(height - 26, point.y + (disp[i].y / dist) * limit));
    });
    temperature *= 0.97;
  }
  return pos;
}

const norm = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');

const STOP_WORDS = new Set([
  'data', 'api', 'apis', 'service', 'services', 'server', 'app', 'apps', 'main', 'core',
  'prod', 'dev', 'test', 'user', 'users', 'system', 'systems', 'platform', 'cloud',
]);

const nameTokens = (value) =>
  String(value || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 4 && !STOP_WORDS.has(token));

// A governed system lands on the graph node whose label or source file names it.
export function matchSystemsToGraph(systems, nodes = []) {
  const matched = new Map();
  const unmatched = [];
  const haystacks = nodes.map((node) => ({ id: node.id, text: norm(`${node.label} ${node.file}`) }));

  systems.forEach((system) => {
    const full = norm(system.name);
    const parts = nameTokens(system.name);
    const node =
      haystacks.find((entry) => full.length >= 4 && entry.text.includes(full)) ||
      haystacks.find((entry) => parts.some((token) => entry.text.includes(token))) ||
      null;
    if (node) matched.set(system.id, node.id);
    else unmatched.push(system);
  });

  return { matched, unmatched };
}