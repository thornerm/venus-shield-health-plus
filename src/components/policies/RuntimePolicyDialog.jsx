import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { POLICY_CATEGORIES, policyCategory, emptyPolicyForm, policyToForm, formToMatch } from '@/lib/shieldPolicies';

const ENFORCEMENT = [
  ['allow', 'Allow', 'Matching actions proceed and are recorded.'],
  ['approval_required', 'Require review', 'Matching actions are held for a human decision.'],
  ['blocked', 'Block', 'Matching actions are refused and cannot be approved.'],
];

export default function RuntimePolicyDialog({ open, onOpenChange, editing, onSaved }) {
  const [form, setForm] = useState(emptyPolicyForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm(editing ? policyToForm(editing) : emptyPolicyForm());
  }, [open, editing]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const match = formToMatch(form);
  const category = POLICY_CATEGORIES[policyCategory({ match, required_decision: form.required_decision })];

  const submit = async (e) => {
    e.preventDefault();
    if (Object.keys(match).length === 0) {
      setError('Add at least one condition. A policy with no conditions never matches an action.');
      return;
    }
    setSaving(true);
    setError('');
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      required_decision: form.required_decision,
      priority: Number(form.priority) || 10,
      match,
      is_active: editing ? editing.is_active : true,
    };
    try {
      if (editing) await base44.entities.ShieldPolicy.update(editing.id, payload);
      else await base44.entities.ShieldPolicy.create(payload);
      onSaved();
    } catch (err) {
      setError(err?.message || 'Could not save the policy.');
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? 'Edit runtime policy' : 'New runtime policy'}</DialogTitle>
          <DialogDescription>An action must meet every condition below for this policy to apply.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label>Policy name</Label>
            <Input className="mt-1" value={form.name} onChange={(e) => set('name', e.target.value)} required />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea className="mt-1" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label>Action types</Label>
              <Input className="mt-1" value={form.action_types} onChange={(e) => set('action_types', e.target.value)} placeholder="issue_refund, export_database" />
              <p className="mt-1 text-[11px] text-muted-foreground">Comma-separated. Empty matches any action.</p>
            </div>
            <div>
              <Label>Target systems</Label>
              <Input className="mt-1" value={form.target_systems} onChange={(e) => set('target_systems', e.target.value)} placeholder="billing, crm" />
              <p className="mt-1 text-[11px] text-muted-foreground">Comma-separated. Empty matches any system.</p>
            </div>
            <div>
              <Label>Minimum amount (USD)</Label>
              <Input className="mt-1" type="number" min="0" value={form.min_amount} onChange={(e) => set('min_amount', e.target.value)} placeholder="10000" />
            </div>
            <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
              <div className="pr-3">
                <Label>Exfiltration pattern</Label>
                <p className="mt-0.5 text-[11px] text-muted-foreground">Bulk data movement to external endpoints.</p>
              </div>
              <Switch checked={form.exfiltration} onCheckedChange={(v) => set('exfiltration', v)} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {ENFORCEMENT.map(([value, label, blurb]) => (
              <button
                key={value}
                type="button"
                onClick={() => set('required_decision', value)}
                className={cn('rounded-md border px-3 py-2.5 text-left transition-colors', form.required_decision === value ? 'border-primary bg-accent' : 'border-border hover:bg-muted')}
              >
                <span className="block text-[13px] font-medium text-foreground">{label}</span>
                <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">{blurb}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <Label>Priority</Label>
              <Input className="mt-1 w-[140px]" type="number" value={form.priority} onChange={(e) => set('priority', e.target.value)} />
            </div>
            <p className="text-[12px] text-muted-foreground">Category: <span className="font-medium text-foreground">{category}</span></p>
          </div>
          {error && <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[13px] text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save policy'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}