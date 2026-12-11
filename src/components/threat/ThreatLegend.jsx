import { THREAT, THREAT_SCALE } from '@/lib/threatMap';

export default function ThreatLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      {THREAT_SCALE.map(({ key, range }) => (
        <span key={key} className="inline-flex items-center gap-1 text-[10.5px] text-muted-foreground">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: THREAT[key].color }} />
          {THREAT[key].label}
          <span className="font-mono text-[9.5px] text-muted-foreground/70">{range}</span>
        </span>
      ))}
      <span className="inline-flex items-center gap-1 text-[10.5px] text-muted-foreground">
        <span className="h-2 w-2 rounded-full border border-[hsl(var(--theme-border-border-2))] bg-[hsl(var(--theme-muted-background-3))]" /> No governed agent
      </span>
      <span className="text-[10px] text-muted-foreground/70">Node size grows with score</span>
    </div>
  );
}