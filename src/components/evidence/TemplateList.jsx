import { useState } from 'react';
import { FileStack, Pencil, Plus, Trash2 } from 'lucide-react';
import StatusPill from '@/components/StatusPill';
import { ASSESSMENT_LABEL, templateFrameworks } from '@/lib/templates';

const ghost = 'rounded-[3px] border border-border bg-card px-2 py-1.5 text-[11.5px] text-foreground hover:bg-muted';

export default function TemplateList({ templates, onNew, onEdit, onGenerate, onDelete }) {
  const [confirmId, setConfirmId] = useState(null);

  return (
    <section className="mt-5 rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div>
          <h2 className="flex items-center gap-2 text-[13px] font-medium text-foreground">
            <FileStack className="h-3.5 w-3.5 text-muted-foreground" /> Documentation templates
          </h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Reusable blueprints. Pick one, choose the vendor, and every item that assessment needs is requested at once.
          </p>
        </div>
        <button onClick={onNew} className="inline-flex items-center gap-2 rounded-[3px] border border-border bg-card px-3 py-1.5 text-[12px] font-medium text-foreground hover:bg-muted">
          <Plus className="h-3.5 w-3.5" /> New template
        </button>
      </div>

      {templates.length === 0 ? (
        <p className="px-4 py-6 text-[12px] text-muted-foreground">
          No templates yet. Create one to standardise the documentation you collect for a new vendor assessment.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
          {templates.map((template) => {
            const count = (template.items || []).length;
            return (
              <div key={template.id} className="flex flex-col rounded-[3px] border border-border bg-white p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[12.5px] font-medium leading-snug text-foreground">{template.name}</p>
                  <StatusPill tone="info">{ASSESSMENT_LABEL[template.assessment_type] || 'Template'}</StatusPill>
                </div>
                {template.description && (
                  <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">{template.description}</p>
                )}
                <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{count} item(s)</p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {templateFrameworks(template).map((framework) => (
                    <StatusPill key={framework} tone="accent">{framework}</StatusPill>
                  ))}
                </div>
                <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
                  <button
                    onClick={() => onGenerate(template)}
                    disabled={!count}
                    className="rounded-[3px] bg-primary px-2.5 py-1.5 text-[11.5px] font-medium text-primary-foreground disabled:opacity-40"
                  >
                    Generate package
                  </button>
                  <button onClick={() => onEdit(template)} aria-label={`Edit ${template.name}`} className={ghost}>
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {confirmId === template.id ? (
                    <>
                      <button
                        onClick={() => {
                          setConfirmId(null);
                          onDelete(template);
                        }}
                        className="rounded-[3px] border border-[hsl(var(--theme-border-border-1))] bg-[hsl(var(--theme-secondary-background-2))] px-2 py-1.5 text-[11.5px] font-medium text-[hsl(var(--theme-destructive-foreground-text-1))]"
                      >
                        Delete?
                      </button>
                      <button onClick={() => setConfirmId(null)} className={ghost}>Cancel</button>
                    </>
                  ) : (
                    <button onClick={() => setConfirmId(template.id)} aria-label={`Delete ${template.name}`} className={ghost}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}