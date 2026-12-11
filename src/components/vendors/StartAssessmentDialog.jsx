import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ASSESSMENT_LABEL } from '@/lib/templates';

const input = 'w-full rounded-[3px] border border-border bg-white px-2.5 py-1.5 text-[12.5px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15';
const label = 'mb-1 block text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground';

export default function StartAssessmentDialog({ open, onOpenChange, vendor, templates, agents, onSubmit }) {
  const [templateId, setTemplateId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const preferred = templates.find((t) => t.assessment_type === 'new_vendor') || templates[0];
    setTemplateId(preferred?.id || '');
    setAgentId('');
  }, [open, templates]);

  const template = templates.find((t) => t.id === templateId);
  const items = template?.items || [];

  const submit = async () => {
    if (!template || !items.length) return;
    setBusy(true);
    await onSubmit({ template, vendor, agent: agents.find((a) => a.id === agentId) || null });
    setBusy(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[560px] rounded-lg p-0">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="text-[14px] font-medium">Start assessment · {vendor?.name}</DialogTitle>
          <DialogDescription className="text-[11.5px] text-muted-foreground">
            Pick a saved template and every document it lists is requested from the vendor at once, instead of typing the
            assessment from scratch.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[60vh] space-y-3 overflow-y-auto px-5 py-4">
          {templates.length === 0 ? (
            <p className="text-[11.5px] leading-relaxed text-muted-foreground">
              No templates saved yet. Save one on the{' '}
              <Link to="/evidence" className="text-primary hover:underline">Evidence packs</Link>{' '}
              page and it will be reusable here for every new vendor.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={label}>Template</label>
                  <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} className={input}>
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={label}>Agent</label>
                  <select value={agentId} onChange={(e) => setAgentId(e.target.value)} className={input}>
                    <option value="">Not agent-specific</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {template?.description && (
                <p className="text-[11px] leading-relaxed text-muted-foreground">{template.description}</p>
              )}

              <div>
                <span className={label}>
                  {items.length} item(s) · {ASSESSMENT_LABEL[template?.assessment_type] || 'Template'}
                </span>
                <ul className="divide-y divide-border rounded-[3px] border border-border bg-white">
                  {items.map((item, index) => (
                    <li key={index} className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                      <span className="text-[11.5px] leading-snug text-foreground">{item.title}</span>
                      <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                        {(item.requirement_refs || [])[0] || item.type || ''}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>

        <DialogFooter className="border-t border-border px-5 py-3">
          <button onClick={() => onOpenChange(false)} className="rounded-[3px] border border-border px-3 py-1.5 text-[12px] text-foreground hover:bg-muted">
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={busy || !templateId || !items.length}
            className="rounded-[3px] bg-primary px-3.5 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40"
          >
            {busy ? 'Starting…' : `Request ${items.length} item(s)`}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}