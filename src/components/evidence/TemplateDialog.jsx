import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { REQUIREMENTS } from '@/lib/packs';
import { ASSESSMENT_TYPES, EVIDENCE_TYPES, emptyTemplateItem } from '@/lib/templates';

const input = 'w-full rounded-[3px] border border-border bg-white px-2.5 py-1.5 text-[12.5px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15';
const label = 'mb-1 block text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground';

const blank = () => ({ name: '', description: '', assessment_type: 'new_vendor', items: [emptyTemplateItem()] });

export default function TemplateDialog({ open, onOpenChange, template, onSubmit }) {
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      template
        ? {
            name: template.name || '',
            description: template.description || '',
            assessment_type: template.assessment_type || 'new_vendor',
            items: (template.items || []).map((item) => ({
              title: item.title || '',
              type: item.type || 'report',
              requirement_key: (item.requirement_refs || [])[0] || '',
              source_system: item.source_system || '',
            })),
          }
        : blank()
    );
  }, [open, template]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const setItem = (index, key, value) =>
    setForm((f) => ({ ...f, items: f.items.map((item, i) => (i === index ? { ...item, [key]: value } : item)) }));

  const addItem = () => setForm((f) => ({ ...f, items: [...f.items, emptyTemplateItem()] }));

  const removeItem = (index) => setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== index) }));

  const filled = form.items.filter((item) => item.title.trim());

  const submit = async () => {
    setBusy(true);
    await onSubmit({
      name: form.name.trim(),
      description: form.description.trim(),
      assessment_type: form.assessment_type,
      items: filled.map((item) => ({
        title: item.title.trim(),
        type: item.type,
        requirement_refs: item.requirement_key ? [item.requirement_key] : [],
        source_system: item.source_system.trim(),
      })),
    });
    setBusy(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[640px] rounded-lg p-0">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="text-[14px] font-medium">{template ? 'Edit template' : 'New evidence template'}</DialogTitle>
          <DialogDescription className="text-[11.5px] text-muted-foreground">
            List the documents a vendor assessment needs. Generating a package turns each item into a request tied to the vendor.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[62vh] space-y-3 overflow-y-auto px-5 py-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_200px]">
            <div>
              <label className={label}>Template name</label>
              <input value={form.name} onChange={set('name')} placeholder="New vendor assessment — core pack" className={input} />
            </div>
            <div>
              <label className={label}>Assessment type</label>
              <select value={form.assessment_type} onChange={set('assessment_type')} className={input}>
                {ASSESSMENT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={label}>When to use it</label>
            <input
              value={form.description}
              onChange={set('description')}
              placeholder="Any vendor that touches PHI or runs a model for a hospital customer."
              className={input}
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className={label}>Documentation items</span>
              <button type="button" onClick={addItem} className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline">
                <Plus className="h-3 w-3" /> Add item
              </button>
            </div>
            <div className="space-y-2">
              {form.items.map((item, index) => (
                <div key={index} className="rounded-[3px] border border-border bg-muted/40 p-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      value={item.title}
                      onChange={(e) => setItem(index, 'title', e.target.value)}
                      placeholder="Signed BAA with subprocessor list"
                      className={input}
                    />
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      aria-label="Remove item"
                      className="rounded-[3px] border border-border bg-card px-2 py-1.5 text-muted-foreground hover:text-[hsl(var(--theme-destructive-text-1))]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <select value={item.type} onChange={(e) => setItem(index, 'type', e.target.value)} className={input}>
                      {EVIDENCE_TYPES.map((t) => (
                        <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
                      ))}
                    </select>
                    <select
                      value={item.requirement_key}
                      onChange={(e) => setItem(index, 'requirement_key', e.target.value)}
                      className={input}
                    >
                      <option value="">No requirement</option>
                      {REQUIREMENTS.map((r) => (
                        <option key={r.key} value={r.key}>{r.key}</option>
                      ))}
                    </select>
                    <input
                      value={item.source_system}
                      onChange={(e) => setItem(index, 'source_system', e.target.value)}
                      placeholder="Source system"
                      className={input}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter className="border-t border-border px-5 py-3">
          <button onClick={() => onOpenChange(false)} className="rounded-[3px] border border-border px-3 py-1.5 text-[12px] text-foreground hover:bg-muted">
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={busy || !form.name.trim() || !filled.length}
            className="rounded-[3px] bg-primary px-3.5 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40"
          >
            {busy ? 'Saving…' : template ? 'Save template' : 'Create template'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}