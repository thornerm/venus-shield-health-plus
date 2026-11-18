import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { addDays } from '@/lib/format';

const input = 'w-full rounded-[3px] border border-border bg-white px-2.5 py-1.5 text-[12.5px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15';
const label = 'mb-1 block text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground';

export default function TrustShareDialog({ open, onOpenChange, onCreate, busy }) {
  const [label, setLabel] = useState('');
  const [createdFor, setCreatedFor] = useState('');
  const [scope, setScope] = useState('Agent register, policy pack, evidence pack');
  const [days, setDays] = useState('30');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border p-0 sm:max-w-md">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="text-[14px] font-medium text-foreground">Create a Trust Page share</DialogTitle>
          <DialogDescription className="text-[11.5px] leading-relaxed text-muted-foreground">
            Read-only, time-limited, and logged. The page never shows PHI — only agent metadata, policy versions and attestation dates.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 px-5 py-4">
          <div>
            <label className={label}>Label</label>
            <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Bayview — committee review" className={input} />
          </div>
          <div>
            <label className={label}>Created for</label>
            <input value={createdFor} onChange={(e) => setCreatedFor(e.target.value)} placeholder="Bayview Health AI governance committee" className={input} />
          </div>
          <div>
            <label className={label}>Scope</label>
            <input value={scope} onChange={(e) => setScope(e.target.value)} className={input} />
          </div>
          <div>
            <label className={label}>Expires in (days)</label>
            <input type="number" min="1" max="90" value={days} onChange={(e) => setDays(e.target.value)} className={input} />
            <p className="mt-1 text-[10.5px] text-muted-foreground">Default 30 days. Expiry is enforced on the public link, not by convention.</p>
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
          <button onClick={() => onOpenChange(false)} className="rounded-[3px] px-3 py-1.5 text-[12px] text-muted-foreground">Cancel</button>
          <button
            disabled={busy || !label.trim()}
            onClick={() => {
              onCreate({ label, created_for: createdFor, scope, expires_date: addDays(Number(days) || 30), days: Number(days) || 30 });
              setLabel('');
              setCreatedFor('');
            }}
            className="rounded-[3px] bg-primary px-3.5 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40"
          >
            Create link
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}