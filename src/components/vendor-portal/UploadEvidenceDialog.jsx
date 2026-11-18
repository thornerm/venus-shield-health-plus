import { useState } from 'react';
import { Paperclip, Upload } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const input = 'w-full rounded-[3px] border border-border bg-white px-2.5 py-1.5 text-[12.5px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/15';
const label = 'mb-1 block text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground';
const TYPES = ['report', 'screenshot', 'config_export', 'attestation', 'baa', 'policy', 'risk_register'];
const EMPTY = { title: '', type: 'report', source_system: '', last_reviewed_date: '', valid_until: '', file_url: '', file_name: '', refs: [] };

export default function UploadEvidenceDialog({ open, onOpenChange, vendor, questionnaire, onDone }) {
  const [form, setForm] = useState(EMPTY);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const required = questionnaire?.required_requirements || [];
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const toggle = (c) => setForm((f) => ({ ...f, refs: f.refs.includes(c) ? f.refs.filter((r) => r !== c) : [...f.refs, c] }));

  const upload = async (file) => {
    if (!file) return;
    setUploading(true);
    const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
    setForm((f) => ({ ...f, file_url: file_uri, file_name: file.name }));
    setUploading(false);
  };

  const submit = async () => {
    setBusy(true);
    await base44.entities.EvidenceItem.create({
      title: form.title,
      type: form.type,
      requirement_refs: form.refs,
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
    onDone();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[520px] rounded-lg p-0">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="text-[14px] font-medium">Upload evidence</DialogTitle>
          <DialogDescription className="text-[11.5px] text-muted-foreground">
            It is checked automatically against {questionnaire?.title || 'the questionnaire'} as soon as you submit.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 px-5 py-4">
          <div>
            <label className={label}>Title</label>
            <input value={form.title} onChange={set('title')} className={input} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={label}>Type</label>
              <select value={form.type} onChange={set('type')} className={input}>
                {TYPES.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div>
              <label className={label}>Source system</label>
              <input value={form.source_system} onChange={set('source_system')} className={input} />
            </div>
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
            <label className={label}>Requirements this covers</label>
            <div className="flex flex-wrap gap-1.5">
              {required.map((c) => (
                <button key={c} type="button" onClick={() => toggle(c)}
                  className={`rounded-[3px] px-2 py-1 font-mono text-[10.5px] ring-1 ${form.refs.includes(c) ? 'bg-accent text-primary ring-primary/20' : 'bg-white text-muted-foreground ring-border'}`}>
                  {c}
                </button>
              ))}
            </div>
          </div>
          <label className="flex cursor-pointer items-center gap-2 rounded-[3px] border border-dashed border-border px-3 py-2 text-[11.5px] text-muted-foreground hover:bg-muted">
            {form.file_name ? <Paperclip className="h-3.5 w-3.5" /> : <Upload className="h-3.5 w-3.5" />}
            <span className="truncate">{uploading ? 'Uploading…' : form.file_name || 'Attach the evidence file'}</span>
            <input type="file" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
          </label>
        </div>
        <DialogFooter className="border-t border-border px-5 py-3">
          <button onClick={() => onOpenChange(false)} className="rounded-[3px] border border-border px-3 py-1.5 text-[12px] hover:bg-muted">Cancel</button>
          <button onClick={submit} disabled={busy || uploading || !form.title.trim() || !form.file_url}
            className="rounded-[3px] bg-primary px-3.5 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40">
            {busy ? 'Submitting…' : 'Submit evidence'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}