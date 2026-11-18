import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { isoDate } from '@/lib/format';

const input = 'w-full rounded-[3px] border border-border bg-white px-2.5 py-1.5 text-[12.5px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15';
const label = 'mb-1 block text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground';

export default function DecisionDialog({ questionnaire, open, onOpenChange, onSubmit, busy }) {
  const [outcome, setOutcome] = useState('approved');
  const [notes, setNotes] = useState('');

  if (!questionnaire) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border p-0 sm:max-w-md">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="text-[14px] font-medium text-foreground">Log the committee outcome</DialogTitle>
          <DialogDescription className="text-[11.5px] leading-relaxed text-muted-foreground">
            {questionnaire.hospital_name} · this feeds the deals-unblocked KPI (target: 60% of sprints).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 px-5 py-4">
          <div>
            <label className={label}>Outcome</label>
            <select value={outcome} onChange={(e) => setOutcome(e.target.value)} className={input}>
              <option value="approved">Approved</option>
              <option value="follow_up">Follow-up requested</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          <div>
            <label className={label}>Decision date</label>
            <input type="date" defaultValue={isoDate()} disabled className={`${input} bg-muted text-muted-foreground`} />
          </div>
          <div>
            <label className={label}>Notes</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="What the committee asked for or decided." className={input} />
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
          <button onClick={() => onOpenChange(false)} className="rounded-[3px] px-3 py-1.5 text-[12px] text-muted-foreground">Cancel</button>
          <button
            disabled={busy}
            onClick={() => onSubmit(outcome, notes)}
            className="rounded-[3px] bg-primary px-3.5 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40"
          >
            Log outcome
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}