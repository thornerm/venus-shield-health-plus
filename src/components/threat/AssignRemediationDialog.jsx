import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

const input =
  'w-full rounded-[3px] border border-border bg-white px-2.5 py-1.5 text-[12.5px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15';
const label = 'mb-1 block text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground';

function inDays(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export default function AssignRemediationDialog({ open, onOpenChange, system, policies = [], evidence = [], onCreate, busy }) {
  const [form, setForm] = useState(null);

  useEffect(() => {
    if (!open) return;
    const policy = policies[0];
    const item = evidence[0];
    setForm({
      title: `Remediate ${system.name}`,
      assignee_name: '',
      assignee_email: '',
      due_date: inDays(14),
      priority: system.level === 'critical' ? 'high' : 'medium',
      policy_option_id: policy?.id || '',
      policy_id: policy?.policy_id || '',
      policy_title: policy?.title || '',
      evidence_item_id: item?.id || '',
      evidence_title: item?.title || '',
      description: `${system.name} scores ${system.score} on the threat map: ${system.blocked} blocked, ${system.pending} pending approval, ${system.gaps} policy gaps. Record what changes and which evidence closes it.`,
    });
  }, [open, system, policies, evidence]);

  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const pickPolicy = (event) => {
    const policy = policies.find((entry) => entry.id === event.target.value);
    setForm({
      ...form,
      policy_option_id: policy?.id || '',
      policy_id: policy?.policy_id || '',
      policy_title: policy?.title || '',
    });
  };

  const pickEvidence = (event) => {
    const item = evidence.find((entry) => entry.id === event.target.value);
    setForm({ ...form, evidence_item_id: item?.id || '', evidence_title: item?.title || '' });
  };

  if (!form) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="text-[14px] font-medium text-foreground">Assign remediation</DialogTitle>
          <DialogDescription className="text-[11.5px] leading-relaxed text-muted-foreground">
            One named owner, a due date, and the policy and evidence the fix has to satisfy. The task appears in Renewal
            alerts and on the calendar schedule.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 px-5 py-4">
          <div>
            <label className={label}>Task</label>
            <input value={form.title} onChange={set('title')} className={input} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>Owner</label>
              <input value={form.assignee_name} onChange={set('assignee_name')} placeholder="Named owner" className={input} />
            </div>
            <div>
              <label className={label}>Owner email</label>
              <input value={form.assignee_email} onChange={set('assignee_email')} placeholder="owner@company.com" className={input} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>Due date</label>
              <input type="date" value={form.due_date} onChange={set('due_date')} className={input} />
            </div>
            <div>
              <label className={label}>Priority</label>
              <select value={form.priority} onChange={set('priority')} className={input}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          <div>
            <label className={label}>Policy this closes</label>
            <select value={form.policy_option_id} onChange={pickPolicy} className={input}>
              <option value="">No policy linked</option>
              {policies.map((policy) => (
                <option key={policy.id} value={policy.id}>
                  {policy.code ? `${policy.code} · ` : ''}
                  {policy.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={label}>Evidence</label>
            <select value={form.evidence_item_id} onChange={pickEvidence} className={input}>
              <option value="">No evidence linked</option>
              {evidence.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={label}>What the fix has to show</label>
            <textarea value={form.description} onChange={set('description')} rows={3} className={input} />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
          <button onClick={() => onOpenChange(false)} className="rounded-[3px] px-3 py-1.5 text-[12px] text-muted-foreground">
            Cancel
          </button>
          <button
            disabled={busy || !form.assignee_name.trim() || !form.title.trim()}
            onClick={() => onCreate(form)}
            className="rounded-[3px] bg-primary px-3.5 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40"
          >
            Assign task
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}