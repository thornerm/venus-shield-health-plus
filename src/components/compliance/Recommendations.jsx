import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

function Item({ control, index }) {
  return (
    <li>
      <Link to={control.to} className="group flex items-start gap-3 rounded-md border border-border p-3 transition-colors hover:bg-muted">
        <span className="mt-0.5 font-mono text-[11px] text-muted-foreground">{String(index + 1).padStart(2, '0')}</span>
        <span className="flex-1">
          <span className="block text-[12.5px] text-foreground">{control.recommendation}</span>
          <span className="mt-0.5 block text-[11px] text-muted-foreground">{control.label} · {control.standard}</span>
        </span>
        <ArrowRight className="mt-0.5 h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
      </Link>
    </li>
  );
}

export default function Recommendations({ gaps, unassessed }) {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <h2 className="text-[13px] font-medium text-foreground">Recommendations for improvement</h2>
      <p className="mt-0.5 text-[11.5px] text-muted-foreground">Ordered by how much each one would raise the score.</p>
      {gaps.length === 0 ? (
        <p className="mt-4 text-[12px] text-muted-foreground">No open gaps on the controls that have records.</p>
      ) : (
        <ol className="mt-4 space-y-2">{gaps.map((c, i) => <Item key={c.id} control={c} index={i} />)}</ol>
      )}
      {unassessed.length > 0 && (
        <>
          <h3 className="mt-5 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Not yet assessed</h3>
          <ol className="mt-2 space-y-2">{unassessed.map((c, i) => <Item key={c.id} control={c} index={i} />)}</ol>
        </>
      )}
    </div>
  );
}