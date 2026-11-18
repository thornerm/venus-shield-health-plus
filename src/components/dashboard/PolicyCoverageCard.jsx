import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import StatusPill, { STATUS_TONE } from '@/components/StatusPill';
import { POLICY_STATUS_LABEL } from '@/lib/constants';

export default function PolicyCoverageCard({ policies = [], bindings = [] }) {
  const templates = policies.filter((p) => !p.is_addon).sort((a, b) => a.code.localeCompare(b.code));
  const addons = policies.filter((p) => p.is_addon);

  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 className="text-[13px] font-medium tracking-[-0.01em] text-foreground">Policy pack</h2>
          <span className="font-mono text-[11px] text-muted-foreground">
            {templates.length} templates · {addons.length} add-ons
          </span>
        </div>
        <Link to="/policies" className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground transition-colors hover:text-foreground">
          Manage <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
      <table className="w-full">
        <thead>
          <tr className="border-b border-border text-left">
            <th className="px-4 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Policy</th>
            <th className="px-2 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Ver.</th>
            <th className="px-2 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Owner</th>
            <th className="px-2 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Bound</th>
            <th className="px-4 py-2 text-right text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {templates.map((p) => {
            const bound = bindings.filter((b) => b.policy_id === p.id && b.status === 'bound').length;
            return (
              <tr key={p.id} className="transition-colors hover:bg-muted">
                <td className="px-4 py-2.5">
                  <span className="mr-2 font-mono text-[10px] text-muted-foreground">{p.code}</span>
                  <span className="text-[12.5px] text-foreground">{p.title}</span>
                </td>
                <td className="px-2 py-2.5 font-mono text-[11.5px] text-muted-foreground">{p.current_version}</td>
                <td className="px-2 py-2.5 text-[12px] text-muted-foreground">{p.owner_name || '—'}</td>
                <td className="px-2 py-2.5 font-mono text-[11.5px] text-foreground">{bound}</td>
                <td className="px-4 py-2.5 text-right">
                  <StatusPill tone={STATUS_TONE[p.status] || 'neutral'}>{POLICY_STATUS_LABEL[p.status]}</StatusPill>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}