import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { CATEGORY_LABEL } from '@/lib/constants';

const input = 'w-full rounded-[3px] border border-border bg-white px-2.5 py-1.5 text-[12.5px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15';
const label = 'mb-1 block text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground';

const EMPTY = { question: '', answer_text: '', category: 'data_governance', requirements: '', evidence_refs: '' };

export default function AddAnswerDialog({ open, onOpenChange, onCreate, busy }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!form.question.trim() || !form.answer_text.trim()) {
      setError('A question pattern and an approved answer are both required.');
      return;
    }
    await onCreate({
      ...form,
      requirements: form.requirements.split(',').map((s) => s.trim()).filter(Boolean),
      evidence_refs: form.evidence_refs.split(',').map((s) => s.trim()).filter(Boolean),
    });
    setForm(EMPTY);
    setError('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="text-[14px] font-medium text-foreground">Add a library answer</DialogTitle>
          <DialogDescription className="text-[11.5px] leading-relaxed text-muted-foreground">
            Reusable answers must be supportable by an artifact the client can produce. No PHI, no patient-specific detail.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 px-5 py-4">
          <div>
            <label className={label}>Question pattern</label>
            <input value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} placeholder="How do you version prompts?" className={input} />
          </div>
          <div>
            <label className={label}>Approved answer</label>
            <textarea value={form.answer_text} onChange={(e) => setForm({ ...form, answer_text: e.target.value })} rows={4} className={input} />
          </div>
          <div>
            <label className={label}>Intake category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={input}>
              {Object.entries(CATEGORY_LABEL).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>Requirements</label>
              <input value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} placeholder="HIPAA-164.308(a)(1), NIST-GOVERN" className={input} />
            </div>
            <div>
              <label className={label}>Evidence refs</label>
              <input value={form.evidence_refs} onChange={(e) => setForm({ ...form, evidence_refs: e.target.value })} placeholder="E-14, E-20" className={input} />
            </div>
          </div>
          {error && <p className="text-[11.5px] text-[hsl(var(--theme-destructive-text-1))]">{error}</p>}
        </div>
        <div className="flex justify-between gap-2 border-t border-border px-5 py-3">
          <p className="self-center text-[10.5px] text-muted-foreground">Stored as manual · reviewed today</p>
          <div className="flex gap-2">
            <button onClick={() => onOpenChange(false)} className="rounded-[3px] px-3 py-1.5 text-[12px] text-muted-foreground">Cancel</button>
            <button onClick={submit} disabled={busy} className="rounded-[3px] bg-primary px-3.5 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40">
              Add to library
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}