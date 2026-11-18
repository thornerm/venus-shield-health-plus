import StatusPill from '@/components/StatusPill';
import { POLICY_STATUS_LABEL } from '@/lib/constants';
import { fmtDate } from '@/lib/format';
import { ArrowRight, Scale } from 'lucide-react';

const JURISDICTION_NOTE = {
  CA: 'California patients · disclosure inside clinical communications',
  CO: 'High-risk AI developers and deployers · effective Jan 1, 2027',
  TX: 'Texas-facing services · disclosure and prohibited-use checklist',
  ONC: 'ONC-certified health IT only · not applied to this client',
};

export default function AddOnCard({ policy, onOpen }) {
  const gated = policy.jurisdiction === 'ONC';
  return (
    <button
      onClick={() => onOpen(policy)}
      className="group flex h-full flex-col rounded-lg border border-border bg-card p-4 text-left transition-colors hover:border-primary/20 hover:bg-muted"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Scale className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">{policy.jurisdiction} · {policy.code}</span>
        </div>
        <StatusPill tone={gated ? 'neutral' : policy.status === 'approved' || policy.status === 'delivered' ? 'ok' : 'warning'}>
          {gated ? 'not applicable' : POLICY_STATUS_LABEL[policy.status]}
        </StatusPill>
      </div>
      <h3 className="mt-2 text-[13px] font-medium leading-snug text-foreground">{policy.title}</h3>
      <p className="mt-1 flex-1 text-[11.5px] leading-relaxed text-muted-foreground">{JURISDICTION_NOTE[policy.jurisdiction]}</p>
      <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
        <span className="font-mono text-[10.5px] text-muted-foreground">
          {policy.current_version} · {policy.approval_date ? fmtDate(policy.approval_date) : 'not approved'}
        </span>
        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
      </div>
    </button>
  );
}