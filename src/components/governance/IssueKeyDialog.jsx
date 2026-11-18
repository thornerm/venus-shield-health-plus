import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

const SELECT = 'mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm';

export default function IssueKeyDialog({ open, onOpenChange, agents, onIssued }) {
  const [agentId, setAgentId] = useState('');
  const [label, setLabel] = useState('');
  const [days, setDays] = useState('90');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [issued, setIssued] = useState('');
  const [copied, setCopied] = useState(false);

  const change = (next) => {
    if (!next) { setIssued(''); setCopied(false); setError(''); setLabel(''); }
    onOpenChange(next);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await base44.functions.invoke('agentKeys', { action: 'create', agent_id: agentId, label, expires_in_days: Number(days) });
      setIssued(res.data.key);
      onIssued();
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Could not issue the key.');
    }
    setBusy(false);
  };

  const copy = async () => {
    await navigator.clipboard.writeText(issued);
    setCopied(true);
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{issued ? 'Copy this key now' : 'Issue a runtime key'}</DialogTitle>
          <DialogDescription>
            {issued ? 'This is the only time the full key is shown. Only its hash is stored, so it cannot be recovered later.' : 'The key lets one agent call the enforce endpoint. It is bound to that agent only.'}
          </DialogDescription>
        </DialogHeader>
        {issued ? (
          <div className="space-y-4">
            <p className="break-all rounded-md border border-border bg-muted p-3 font-mono text-[12px]">{issued}</p>
            <div className="flex gap-2">
              <Button onClick={copy} className="flex-1">{copied ? 'Copied' : 'Copy key'}</Button>
              <Button variant="outline" onClick={() => change(false)}>Done</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label>Agent</Label>
              <select required value={agentId} onChange={(e) => setAgentId(e.target.value)} className={SELECT}>
                <option value="">Choose an agent</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.agent_id} disabled={a.review_status !== 'reviewed'}>
                    {a.name}{a.review_status !== 'reviewed' ? ' (passport not reviewed)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div><Label>Label</Label><Input value={label} maxLength={80} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Production MCP proxy" /></div>
            <div>
              <Label>Expires</Label>
              <select value={days} onChange={(e) => setDays(e.target.value)} className={SELECT}>
                <option value="30">In 30 days</option>
                <option value="90">In 90 days</option>
                <option value="365">In 1 year</option>
                <option value="0">Never</option>
              </select>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={busy} className="w-full">{busy ? 'Issuing…' : 'Issue key'}</Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}