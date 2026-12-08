import { Fragment, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/lib/AuthContext';
import VerdictBadge from './VerdictBadge';

// Time left in the approval window of a held action.
function windowLeft(r) {
  if (r.status !== 'pending_approval' || !r.approval_expires_at) return null;
  const ms = new Date(r.approval_expires_at) - Date.now();
  if (ms <= 0) return { expired: true, label: 'Window closed' };
  const h = Math.ceil(ms / 3600000);
  return { expired: false, label: h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h left` : `${h}h left` };
}

export default function DecisionLog({ records, onChanged }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const isAdmin = user?.role === 'admin';
  const [openId, setOpenId] = useState(null);

  const decide = async (r, decision) => {
    try {
      await base44.functions.invoke('decideAction', { record_id: r.id, decision });
    } catch (err) {
      toast({ title: 'Decision not recorded', description: err?.response?.data?.error || err.message, variant: 'destructive' });
    }
    onChanged();
  };

  if (!records.length) return <p className="text-sm text-muted-foreground">No governed actions yet. Evaluate one to start the log.</p>;

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card">
      <table className="w-full text-left text-[13px]">
        <thead className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
          <tr>{['', 'When', 'Agent', 'Action', 'Target', 'Amount', 'Verdict', 'Status', 'Approval window', ''].map((h, i) => <th key={h || `col-${i}`} className="px-3 py-2 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody>
          {records.map((r) => {
            const selfRequested = user && r.requested_by?.includes(user.email);
            const left = windowLeft(r);
            const open = openId === r.id;
            return (
              <Fragment key={r.id}>
                <tr className="border-b border-border last:border-0">
                  <td className="py-2 pl-3 pr-0 align-top">
                    <button
                      onClick={() => setOpenId(openId === r.id ? null : r.id)}
                      aria-label="Show reasoning trace"
                      aria-expanded={openId === r.id}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <ChevronRight className={`h-3.5 w-3.5 transition-transform ${openId === r.id ? 'rotate-90' : ''}`} />
                    </button>
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{new Date(r.created_date).toLocaleString()}</td>
                  <td className="px-3 py-2">{r.agent_name}</td>
                  <td className="px-3 py-2 font-mono text-[12px]">{r.action_type}</td>
                  <td className="px-3 py-2">{r.target_system}</td>
                  <td className="px-3 py-2">${Number(r.amount_usd || 0).toLocaleString()}</td>
                  <td className="px-3 py-2"><VerdictBadge value={r.decision} /></td>
                  <td className="px-3 py-2"><VerdictBadge value={r.status} /></td>
                  <td className={`px-3 py-2 whitespace-nowrap text-[12px] ${left?.expired ? 'font-medium text-destructive' : 'text-muted-foreground'}`}>{left?.label}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {r.status === 'pending_approval' && isAdmin && !selfRequested && (
                      <span className="flex gap-1.5">
                        {!left?.expired && <Button size="sm" onClick={() => decide(r, 'approved')}>Approve</Button>}
                        <Button size="sm" variant="outline" onClick={() => decide(r, 'denied')}>Deny</Button>
                      </span>
                    )}
                    {r.status === 'pending_approval' && selfRequested && <span className="text-[11px] text-muted-foreground">Self-approval not allowed</span>}
                  </td>
                </tr>
                {open && (
                  <tr className="border-b border-border bg-muted/40 last:border-0">
                    <td />
                    <td colSpan={9} className="px-3 pb-3 pt-1">
                      <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Reasoning trace</p>
                      {(r.reasons || []).length ? (
                        <ol className="mt-1.5 space-y-1">
                          {r.reasons.map((reason, index) => (
                            <li key={index} className="flex gap-2 text-[12px] leading-snug text-foreground">
                              <span className="font-mono text-[10.5px] text-muted-foreground">{index + 1}.</span>
                              <span>{reason}</span>
                            </li>
                          ))}
                        </ol>
                      ) : (
                        <p className="mt-1.5 text-[12px] text-muted-foreground">No reasoning was recorded for this evaluation.</p>
                      )}
                      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                        {r.policy_matched_name
                          ? `Decisive policy · ${r.policy_matched_name}${r.policy_matched_priority != null ? ` (priority ${r.policy_matched_priority})` : ''}`
                          : 'No policy matched'}
                        {r.requested_by ? ` · Requested by ${r.requested_by}` : ''}
                        {r.decided_by ? ` · Decided by ${r.decided_by}` : ''}
                      </p>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}