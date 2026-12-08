import { useMemo } from 'react';
import { THREAT, layoutForce, layoutRing } from '@/lib/threatMap';

const W = 900;
const H = 560;

export default function ThreatCanvas({ mode, systems = [], graph, threatByNode, selected, onSelect }) {
  const ring = useMemo(() => (mode === 'network' ? layoutRing(systems, W, H) : []), [mode, systems]);

  const graphLayout = useMemo(() => {
    if (mode !== 'graph' || !graph) return [];
    const positions = layoutForce(graph.nodes, graph.links, W, H);
    return graph.nodes.map((node, i) => ({ ...node, x: positions[i].x, y: positions[i].y }));
  }, [mode, graph]);

  const posById = useMemo(() => new Map(graphLayout.map((node) => [node.id, node])), [graphLayout]);

  if (mode === 'graph') {
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Graphify code graph with agentic threat locations">
        <g>
          {graph.links.map((link, i) => {
            const from = posById.get(link.source);
            const to = posById.get(link.target);
            if (!from || !to) return null;
            return <line key={i} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="#E2E8F0" strokeWidth={0.8} />;
          })}
        </g>
        {graphLayout.map((node) => {
          const threat = threatByNode?.get(node.id);
          const tone = threat ? THREAT[threat.level] : null;
          const isSelected = selected?.kind === 'node' && selected.id === node.id;
          const radius = threat ? 5 + Math.min(threat.score, 10) * 1.1 : 3.5;
          return (
            <g key={node.id} onClick={() => onSelect({ kind: 'node', id: node.id })} className="cursor-pointer">
              <circle
                cx={node.x}
                cy={node.y}
                r={radius}
                fill={tone ? tone.tint : '#F1F5F9'}
                stroke={tone ? tone.color : '#94A3B8'}
                strokeWidth={isSelected ? 2.6 : threat ? 1.8 : 1.2}
              />
              {threat && (
                <text x={node.x} y={node.y - radius - 4} textAnchor="middle" fill="#334155" fontSize={9}>
                  {node.label.slice(0, 26)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    );
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Agent network with threat levels per system">
      <circle cx={W / 2} cy={H / 2} r={46} fill="#F1F5F9" stroke="#CBD5E1" />
      <text x={W / 2} y={H / 2 - 3} textAnchor="middle" fill="#0F172A" fontSize={11} fontWeight={600}>
        Governed fleet
      </text>
      <text x={W / 2} y={H / 2 + 13} textAnchor="middle" fill="#64748B" fontSize={10}>
        {systems.length} systems
      </text>

      {ring.map((system) => (
        <line
          key={`edge-${system.id}`}
          x1={W / 2}
          y1={H / 2}
          x2={system.x}
          y2={system.y}
          stroke={THREAT[system.level].color}
          strokeWidth={1 + Math.min(system.score, 8) * 0.35}
          opacity={0.4}
          strokeDasharray={system.level === 'low' ? '4 4' : undefined}
        />
      ))}

      {ring.map((system) => {
        const tone = THREAT[system.level];
        const isSelected = selected?.kind === 'system' && selected.id === system.id;
        const radius = 16 + Math.min(system.score, 10) * 0.9;
        const actionCount = system.blocked + system.approval + system.pending;
        return (
          <g key={system.id} onClick={() => onSelect({ kind: 'system', id: system.id })} className="cursor-pointer">
            <circle
              cx={system.x}
              cy={system.y}
              r={radius}
              fill={tone.tint}
              stroke={tone.color}
              strokeWidth={isSelected ? 3 : 1.6}
            />
            <text x={system.x} y={system.y + 3.5} textAnchor="middle" fill={tone.color} fontSize={10} fontWeight={600}>
              {actionCount}
            </text>
            <text x={system.x} y={system.y + radius + 14} textAnchor="middle" fill="#334155" fontSize={10.5}>
              {system.name.slice(0, 26)}
            </text>
          </g>
        );
      })}

      {ring.map((system) =>
        system.agents.map((name, i) => {
          const count = system.agents.length;
          const spread = Math.PI * 0.9;
          const angle = system.angle - spread / 2 + (count === 1 ? spread / 2 : (i / (count - 1)) * spread);
          const x = system.x + Math.cos(angle) * 42;
          const y = system.y + Math.sin(angle) * 42;
          return (
            <g key={`${system.id}-${name}`}>
              <line x1={system.x} y1={system.y} x2={x} y2={y} stroke="#CBD5E1" strokeWidth={1} />
              <circle cx={x} cy={y} r={4.5} fill="#0B2C65" opacity={0.85} />
            </g>
          );
        })
      )}
    </svg>
  );
}