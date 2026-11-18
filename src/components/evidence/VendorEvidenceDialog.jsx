import { useState } from 'react';
import { Paperclip, Upload } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const input = 'w-full rounded-[3px] border border-border bg-white px-2.5 py-1.5 text-[12.5px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15';
const label = 'mb-1 block text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground';

const TYPES = ['report', 'screenshot', 'config_export', 'attestation', 'baa', 'policy', 'risk_register'];

const EMPTY = { title: '', type: 'report', vendor_id: '', agent_id: '', source_system: '', last_reviewed_date: '', valid_until: '', file_url: '', file_name: '', refs: [] };

export default function VendorEvidenceDialog({ open, onOpenChange, vendors, agents, questionnaire, onSubmit }) {
  const [form, setForm] = useState(EMPTY);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);

  const required = questionnaire?.required_requirements || [];
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const toggleRef = (code) =>
    setForm((f) => ({ ...f, refs: f.refs.includes(code) ? f.refs.filter((r) => r !== code) : [...f.refs, code] }));

  const upload = async (file) => {
    if (!file) return;
    setUploading(true);
    const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
    setForm((f) => ({ ...f, file_url: file_uri, file_name: file.name }));
    setUploading(false);
  };

  const submit = async () => {
    const vendor = vendors.find((v) => v.id === form.vendor_id);
    const agent = agents.find((a) => a.id === form.agent_id);
    if (!vendor || !form.title.trim()) return;
    setBusy(true);
    await onSubmit({
      title: form.title,
      type: form.type,
      requirement_refs: form.refs,
      agent_id: agent?.id || '',
      agent_name: agent?.name || '',
      source_system: form.source_system,
      file_url: form.file_url,
      last_reviewed_date: form.last_reviewed_date || null,
      valid_until: form.valid_until || null,
      status: 'current',
      submitter_type: 'vendor',
      vendor_id: vendor.id,
      vendor_name: vendor.name,
      review_status: 'pending_check',
    });
    setBusy(false);
    setForm(EMPTY);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[560px] rounded-lg p-0">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="text-[14px] font-medium">Add vendor evidence</DialogTitle>
          <DialogDescription className="text-[11.5px] text-muted-foreground">
            Checked automatically against {questionnaire?.title || 'the active questionnaire'} the moment it is saved.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 px-5 py-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={label}>Submitted by vendor</label>
              <select value={form.vendor_id} onChange={set('vendor_id')} className={input}>
                <option value="">Select vendor…</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>Evidence type</label>
              <select value={form.type} onChange={set('type')} className={input}>
                {TYPES.map((t) => (
                  <option key={t} value={t}>{t.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={label}>Title</label>
            <input value={form.title} onChange={set('title')} placeholder="Helix Cloud model card" className={input} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={label}>Agent</label>
              <select value={form.agent_id} onChange={set('agent_id')} className={input}>
                <option value="">Not agent-specific</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>Source system</label>
              <input value={form.source_system} onChange={set('source_system')} placeholder="Vanta, AWS Bedrock…" className={input} />
            </div>
          </div>

          <div>
            <label className={label}>Requirements this item covers</label>
            <div className="flex flex-wrap gap-1.5">
              {required.length ? (
                required.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => toggleRef(code)}
                    className={`rounded-[3px] px-2 py-1 font-mono text-[10.5px] ring-1 ${
                      form.refs.includes(code) ? 'bg-accent text-primary ring-primary/20' : 'bg-white text-muted-foreground ring-border'
                    }`}
                  >
                    {code}
                  </button>
                ))
              ) : (
                <span className="text-[11px] text-muted-foreground">No required requirements on the active questionnaire.</span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={label}>Last reviewed</label>
              <input type="date" value={form.last_reviewed_date} onChange={set('last_reviewed_date')} className={input} />
            </div>
            <div>
              <label className={label}>Valid until</label>
              <input type="date" value={form.valid_until} onChange={set('valid_until')} className={input} />
            </div>
          </div>

          <div>
            <label className={label}>Supporting file</label>
            <label className="flex cursor-pointer items-center gap-2 rounded-[3px] border border-dashed border-border px-3 py-2 text-[11.5px] text-muted-foreground hover:bg-muted">
              {form.file_name ? <Paperclip className="h-3.5 w-3.5" /> : <Upload className="h-3.5 w-3.5" />}
              <span className="truncate">{uploading ? 'Uploading…' : form.file_name || 'Attach the evidence file'}</span>
              <input type="file" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
            </label>
          </div>
        </div>

        <DialogFooter className="border-t border-border px-5 py-3">
          <button onClick={() => onOpenChange(false)} className="rounded-[3px] border border-border px-3 py-1.5 text-[12px] text-foreground hover:bg-muted">
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={busy || uploading || !form.title.trim() || !form.vendor_id}
            className="rounded-[3px] bg-primary px-3.5 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40"
          >
            {busy ? 'Submitting…' : 'Submit evidence'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}