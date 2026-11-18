import { useCallback, useEffect, useState } from 'react';
import { KeyRound } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import VerdictBadge from './VerdictBadge';
import IssueKeyDialog from './IssueKeyDialog';

const date = (v) => (v ? new Date(v).toLocaleDateString() : '');

export default function RuntimeKeysTab({ agents }) {
  const { toast } = useToast();
  const [keys, setKeys] = useState(null);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    const res = await base44.functions.invoke('agentKeys', { action: 'list' });
    setKeys(res.data.keys);
  }, []);

  useEffect(() => { load(); }, [load]);

  const revoke = async (k) => {
    if (!window.confirm(`Revoke key ${k.key_prefix}…? The agent using it will be refused immediately.`)) return;
    try {
      await base44.functions.invoke('agentKeys', { action: 'revoke', key_id: k.id });
      toast({ title: 'Key revoked', description: `${k.key_prefix}…` });
      load();
    } catch (err) {
      toast({ title: 'Could not revoke', description: err?.response?.data?.error || err.message, variant: 'destructive' });
    }
  };

  const name = (id) => agents.find((a) => a.agent_id === id)?.name || id;
  const expiredCount = (keys || []).filter((k) => k.state === 'expired').length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-2xl text-[13px] text-muted-foreground">
          An agent sends its key as a Bearer token to <span className="font-mono text-[12px]">POST /functions/enforce</span> before each action, then polls <span className="font-mono text-[12px]">/functions/enforceStatus</span> while an action is held for approval.
        </p>
        <Button onClick={() => setOpen(true)}><KeyRound className="mr-2 h-4 w-4" />Issue key</Button>
      </div>
      {expiredCount > 0 && (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[13px] text-destructive">
          {expiredCount} {expiredCount === 1 ? 'key has' : 'keys have'} expired and {expiredCount === 1 ? 'is' : 'are'} refused by the enforce endpoint. Issue a new key for the agent to restore access.
        </p>
      )}
      {!keys ? (
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" />
      ) : !keys.length ? (
        <p className="text-sm text-muted-foreground">No runtime keys yet. Issue one to let an agent call the enforce endpoint.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr>{['Agent', 'Label', 'Key', 'Status', 'Issued', 'Expires', 'Last used', ''].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody>
              {keys.map((k) => (
                <tr key={k.id} className="border-b border-border last:border-0">
                  <td className="px-3 py-2 font-medium">{name(k.agent_id)}</td>
                  <td className="px-3 py-2">{k.label || <span className="text-muted-foreground">No label</span>}</td>
                  <td className="px-3 py-2 font-mono text-[12px]">{k.key_prefix}…</td>
                  <td className="px-3 py-2"><VerdictBadge value={k.state} /></td>
                  <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{date(k.created_date)}</td>
                  <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{date(k.expires_at) || 'Never'}</td>
                  <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{k.last_used_at ? new Date(k.last_used_at).toLocaleString() : 'Never used'}</td>
                  <td className="px-3 py-2 text-right">{k.status === 'active' && <Button size="sm" variant="outline" onClick={() => revoke(k)}>Revoke</Button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <IssueKeyDialog open={open} onOpenChange={setOpen} agents={agents} onIssued={load} />
    </div>
  );
}