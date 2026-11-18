const STYLES = {
  allow: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  executed: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  approved: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  approval_required: 'bg-amber-50 text-amber-800 ring-amber-200',
  pending_approval: 'bg-amber-50 text-amber-800 ring-amber-200',
  blocked: 'bg-red-50 text-red-800 ring-red-200',
  denied: 'bg-red-50 text-red-800 ring-red-200',
  active: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  revoked: 'bg-red-50 text-red-800 ring-red-200',
  expired: 'bg-amber-50 text-amber-800 ring-amber-200',
};

export default function VerdictBadge({ value }) {
  return (
    <span className={`inline-flex rounded-[3px] px-2 py-0.5 text-[11px] font-medium capitalize ring-1 ${STYLES[value] || 'bg-muted text-muted-foreground ring-border'}`}>
      {String(value || '').replace(/_/g, ' ')}
    </span>
  );
}