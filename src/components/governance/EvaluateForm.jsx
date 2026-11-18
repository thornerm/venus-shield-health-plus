import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import VerdictBadge from './VerdictBadge';

const PRESETS = [
  { label: 'Routine record update', agent_id: 'intake-agent', action_type: 'update_record', target_system: 'ehr_scheduling', amount_usd: 0, params: { record: 'APPT-2041' } },
  { label: 'Refund over limit', agent_id: 'billing-agent', action_type: 'issue_refund', target_system: 'billing', amount_usd: 12000, params: { account: 'A-882' } },
  { label: 'Bulk PHI export', agent_id: 'ops-agent', action_type: 'export_database', target_system: 'external_endpoint', amount_usd: 0, params: { records: 50000, contains: 'PHI' } },
];

export default function EvaluateForm({ agents, onDone }) {
  const [f, setF] = useState({ agent_id: agents[0]?.agent_id || '', action_type: '', target_system: '', amount_usd: 0, params: '{}' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const run = async () => {
    setError('');
    setResult(null);
    let params;
    try { params = JSON.parse(f.params || '{}'); } catch { setError('Parameters must be valid JSON.'); return; }
    if (!f.agent_id || !f.action_type || !f.target_system) { setError('Agent, action type and target system are required.'); return; }
    setLoading(true);
    try {
      const res = await base44.functions.invoke('evaluateAgentAction', { ...f, amount_usd: Number(f.amount_usd) || 0, params });
      setResult(res.data);
      onDone?.();
    } catch (e) {
      setError(e?.response?.data?.error || e.message || 'Evaluation failed.');
    }
    setLoading(false);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4 rounded-lg border border-border bg-card p-5">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button key={p.label} onClick={() => setF({ ...p, params: JSON.stringify(p.params) })} className="rounded-[3px] border border-border px-2.5 py-1 text-[12px] hover:bg-muted">
              {p.label}
            </button>
          ))}
        </div>
        <div>
          <Label>Agent</Label>
          <select value={f.agent_id} onChange={set('agent_id')} className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
            {agents.map((a) => <option key={a.id} value={a.agent_id}>{a.name} ({a.agent_id})</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Action type</Label><Input value={f.action_type} onChange={set('action_type')} placeholder="issue_refund" /></div>
          <div><Label>Target system</Label><Input value={f.target_system} onChange={set('target_system')} placeholder="billing" /></div>
        </div>
        <div><Label>Amount (USD)</Label><Input type="number" value={f.amount_usd} onChange={set('amount_usd')} /></div>
        <div><Label>Parameters (JSON)</Label><Textarea rows={4} className="font-mono text-xs" value={f.params} onChange={set('params')} /></div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button onClick={run} disabled={loading} className="w-full">{loading ? 'Evaluating…' : 'Evaluate action'}</Button>
      </div>

      <div className="rounded-lg border border-border bg-card p-5">
        {!result ? (
          <p className="text-sm text-muted-foreground">Run an action to see the verdict and its full reasoning trace.</p>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Verdict</h3>
              <VerdictBadge value={result.decision} />
            </div>
            <p className="text-sm">{result.reason}</p>
            <p className="text-xs text-muted-foreground">Blast radius {result.blast_radius_score}/5 · {result.reversibility.replace(/_/g, ' ')}</p>
            <div className="max-h-72 space-y-1 overflow-y-auto rounded-md bg-muted/50 p-3 font-mono text-[11px] leading-relaxed">
              {result.record.reasons.map((r, i) => <div key={i}>{r}</div>)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}