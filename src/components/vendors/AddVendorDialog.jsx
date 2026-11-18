import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

const input = 'w-full rounded-[3px] border border-border bg-white px-2.5 py-1.5 text-[12.5px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15';
const label = 'mb-1 block text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground';

const EMPTY = { name: '', category: 'subprocessor', baa_status: 'none', phi_access: true, risk_score: 50, owner_name: '', data_classes: '', notes: '' };

export default function AddVendorDialog({ open, onOpenChange, onCreate, busy }) {
  const [form, setForm] = useState(EMPTY);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="text-[14px] font-medium text-foreground">Add vendor or subprocessor</DialogTitle>
          <DialogDescription className="text-[11.5px] leading-relaxed text-muted-foreground">
            The HIPAA risk analysis must cover AI subprocessors (45 CFR 164.308(a)(1)). Any vendor with PHI exposure needs its own
            BAA review, even where an upstream BAA exists.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 px-5 py-4">
          <div>
            <label className={label}>Vendor name</label>
            <input value={form.name} onChange={set('name')} placeholder="Pinecone" className={input} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>Category</label>
              <select value={form.category} onChange={set('category')} className={input}>
                <option value="llm_provider">LLM provider</option>
                <option value="subprocessor">Subprocessor</option>
                <option value="infrastructure">Infrastructure</option>
                <option value="analytics">Analytics</option>
                <option value="consulting">Consulting</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className={label}>BAA status</label>
              <select value={form.baa_status} onChange={set('baa_status')} className={input}>
                <option value="signed">Signed</option>
                <option value="in_review">In review</option>
                <option value="none">None</option>
                <option value="not_required">Not required</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>Risk score (0–100)</label>
              <input type="number" min="0" max="100" value={form.risk_score} onChange={set('risk_score')} className={input} />
            </div>
            <div>
              <label className={label}>Owner</label>
              <input value={form.owner_name} onChange={set('owner_name')} placeholder="Named owner" className={input} />
            </div>
          </div>
          <div>
            <label className={label}>Data classes</label>
            <input value={form.data_classes} onChange={set('data_classes')} placeholder="Embeddings from clinical text" className={input} />
          </div>
          <label className="flex items-center gap-2 text-[12px] text-foreground">
            <input type="checkbox" checked={form.phi_access} onChange={(e) => setForm({ ...form, phi_access: e.target.checked })} className="h-3.5 w-3.5 rounded-[2px] border-border" />
            PHI-capable vendor
          </label>
        </div>
        <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
          <button onClick={() => onOpenChange(false)} className="rounded-[3px] px-3 py-1.5 text-[12px] text-muted-foreground">Cancel</button>
          <button
            disabled={busy || !form.name.trim()}
            onClick={async () => {
              await onCreate({ ...form, risk_score: Number(form.risk_score) });
              setForm(EMPTY);
            }}
            className="rounded-[3px] bg-primary px-3.5 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40"
          >
            Add vendor
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}