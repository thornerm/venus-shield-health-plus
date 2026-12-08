import FileAccessButtons from '@/components/evidence/FileAccessButtons';
import StatusPill from '@/components/StatusPill';

const BAR = {
  ok: 'bg-[#067647]',
  warn: 'bg-[#B54708]',
  none: 'bg-[#B42318]',
};

const toneOf = (percent) => (percent >= 60 ? 'ok' : percent > 0 ? 'warn' : 'none');

export default function EvidenceInventoryTable({ items, scores, total }) {
  if (!items.length) {
    return <p className="px-4 py-6 text-center text-[12px] text-muted-foreground">No evidence items recorded yet.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px]">
        <thead>
          <tr className="border-b border-border bg-muted text-left">
            {['Evidence', 'Type', 'Requirements fulfilled', 'Status'].map((h) => (
              <th key={h} className="px-4 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((item) => {
            const score = scores.get(item.id) || { met: 0, total, percent: 0, keys: [] };
            const tone = toneOf(score.percent);
            return (
              <tr key={item.id}>
                <td className="max-w-[300px] px-4 py-2.5">
                  <p className="truncate text-[11.5px] text-foreground">{item.title}</p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {(item.requirement_refs || []).slice(0, 3).join(' · ') || 'no requirement refs'}
                  </p>
                </td>
                <td className="px-4 py-2.5 text-[11px] text-muted-foreground">{item.type.replace(/_/g, ' ')}</td>
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11.5px] text-foreground">
                      {score.met}
                      <span className="text-muted-foreground"> / {score.total}</span>
                    </span>
                    <span className="inline-block h-1.5 w-16 overflow-hidden rounded-full bg-muted align-middle">
                      <span className={`block h-full rounded-full ${BAR[tone]}`} style={{ width: `${score.percent}%` }} />
                    </span>
                    <span className="text-[10.5px] text-muted-foreground">{score.percent}%</span>
                  </div>
                  {score.keys.length > 0 && (
                    <p className="mt-0.5 max-w-[240px] truncate text-[10px] text-muted-foreground">{score.keys.join(' · ')}</p>
                  )}
                </td>
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-3">
                    <FileAccessButtons item={item} role="reviewer" source="evidence_packs" />
                    <StatusPill tone={item.status === 'current' ? 'ok' : item.status === 'expired' ? 'critical' : 'warning'}>
                      {item.status}
                    </StatusPill>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}