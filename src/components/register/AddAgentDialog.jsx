import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { PLATFORM_LABEL } from '@/lib/constants';

const input = 'w-full rounded-[3px] border border-border bg-white px-2.5 py-1.5 text-[12.5px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15';
const label = 'mb-1 block text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground';

const EMPTY = { name: '', platform: 'manual_csv', model: '', owner_name: '', tools: '', data_sources: '', phi_capable: true };

export default function AddAgentDialog({ open, onOpenChange, onCreate, busy }) {
  const [form, setForm] = useState(EMPTY);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async () => {
    await onCreate({ ...form });
    setForm(EMPTY);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="text-[14px] font-medium text-foreground">Add agent manually</DialogTitle>
          <DialogDescription className="text-[11.5px] leading-relaxed text-muted-foreground">
            For platforms without a read-only connector. Manual entries carry a self-attested badge and are reconciled at each
            quarterly attestation.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 px-5 py-4">
          <div>
            <label className={label}>Agent name</label>
            <input value={form.name} onChange={set('name')} placeholder="e.g. prior-auth-triage-agent" className={input} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>Platform</label>
              <select value={form.platform} onChange={set('platform')} className={input}>
                {Object.entries(PLATFORM_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>Model</label>
              <input value={form.model} onChange={set('model')} placeholder="GPT-4o" className={input} />
            </div>
          </div>
          <div>
            <label className={label}>Owner</label>
            <input value={form.owner_name} onChange={set('owner_name')} placeholder="Named accountable owner" className={input} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>Tools / actions</label>
              <input value={form.tools} onChange={set('tools')} placeholder="FHIR read, email send" className={input} />
            </div>
            <div>
              <label className={label}>Data sources</label>
              <input value={form.data_sources} onChange={set('data_sources')} placeholder="Encounter notes" className={input} />
            </div>
          </div>
          <label className="flex items-center gap-2 pt-1 text-[12px] text-foreground">
            <input
              type="checkbox"
              checked={form.phi_capable}
              onChange={(e) => setForm({ ...form, phi_capable: e.target.checked })}
              className="h-3.5 w-3.5 rounded-[2px] border-border"
            />
            PHI-capable — requires a human-oversight binding
          </label>
        </div>
        <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
          <button onClick={() => onOpenChange(false)} className="rounded-[3px] px-3 py-1.5 text-[12px] text-muted-foreground">Cancel</button>
          <button
            onClick={submit}
            disabled={busy || !form.name.trim()}
            className="rounded-[3px] bg-primary px-3.5 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40"
          >
            Add to register
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}