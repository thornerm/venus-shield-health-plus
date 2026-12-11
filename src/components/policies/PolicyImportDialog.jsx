import { useEffect, useMemo, useState } from 'react';
import { FileDown, FileUp, Upload } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import { buildPolicyImport, policyImportTemplate } from '@/lib/policyImport';
import { downloadFile } from '@/lib/format';
import PolicyImportPreview from '@/components/policies/PolicyImportPreview';

const CHUNK = 40;

export default function PolicyImportDialog({ open, onOpenChange, existingPolicies, onImported }) {
  const { toast } = useToast();
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState('');
  const [mode, setMode] = useState('update');
  const [excluded, setExcluded] = useState(new Set());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) {
      setText('');
      setFileName('');
      setExcluded(new Set());
      setBusy(false);
    }
  }, [open]);

  useEffect(() => {
    setExcluded(new Set());
  }, [text]);

  const parsed = useMemo(
    () => (text.trim() ? buildPolicyImport(text, existingPolicies) : { rows: [], error: '' }),
    [text, existingPolicies]
  );
  const validRows = parsed.rows.filter((r) => !r.issues.length);
  const includedRows = validRows.filter((r) => !excluded.has(r.index));
  const duplicateCount = includedRows.filter((r) => r.duplicateOf).length;

  const readFile = async (file) => {
    if (!file) return;
    setFileName(file.name);
    setText(await file.text());
  };

  const toggle = (index) => {
    setExcluded((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const runImport = async () => {
    setBusy(true);
    const creates = includedRows.filter((r) => !r.duplicateOf || mode === 'new');
    const updates = includedRows
      .filter((r) => r.duplicateOf && mode === 'update')
      .map((r) => ({ id: r.duplicateOf.id, ...r.payload }));
    try {
      for (let i = 0; i < creates.length; i += CHUNK) {
        await base44.entities.Policy.bulkCreate(creates.slice(i, i + CHUNK).map((r) => r.payload));
      }
      for (let i = 0; i < updates.length; i += CHUNK) {
        await base44.entities.Policy.bulkUpdate(updates.slice(i, i + CHUNK));
      }
      await onImported();
      toast({
        title: 'Import complete',
        description: `${creates.length} policies added, ${updates.length} updated.`,
      });
      onOpenChange(false);
    } catch (error) {
      setBusy(false);
      toast({ title: 'Import failed', description: error.message || 'The file could not be imported.', variant: 'destructive' });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto border-border p-0 sm:max-w-4xl">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="font-display text-[20px] font-normal text-foreground">Import policies from CSV</DialogTitle>
          <DialogDescription className="text-[11.5px] leading-relaxed text-muted-foreground">
            Upload the export from your previous system. Columns are matched by name, and every row is checked before anything is saved.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-5 py-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-muted/40 px-4 py-5 text-center hover:bg-muted">
              <Upload className="h-4 w-4 text-muted-foreground" />
              <span className="text-[12px] font-medium text-foreground">{fileName || 'Choose a CSV file'}</span>
              <span className="text-[11px] text-muted-foreground">.csv, .tsv or .txt — up to 10 MB</span>
              <input type="file" accept=".csv,.tsv,.txt,text/csv" className="hidden" onChange={(e) => readFile(e.target.files?.[0])} />
            </label>
            <div className="rounded-lg border border-border bg-card px-4 py-3">
              <p className="text-[12px] font-medium text-foreground">Need the column layout?</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                Required: code, title, template key. Optional: jurisdiction, status, version, owner, dates, summary, body.
              </p>
              <button
                onClick={() => downloadFile(policyImportTemplate(), 'venus-shield-policy-import-template.csv')}
                className="mt-2 inline-flex items-center gap-1.5 rounded-[3px] border border-border px-2.5 py-1.5 text-[11.5px] text-foreground hover:bg-muted"
              >
                <FileDown className="h-3 w-3" /> Download template
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="policy-csv-paste" className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
              Or paste CSV rows
            </label>
            <textarea
              id="policy-csv-paste"
              value={text}
              onChange={(e) => { setFileName(''); setText(e.target.value); }}
              rows={4}
              placeholder={'code,title,template_key,status\nP-1,AI Acceptable Use,ai_acceptable_use,approved'}
              className="mt-1.5 w-full rounded-[3px] border border-border bg-white px-2.5 py-2 font-mono text-[11.5px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>

          {parsed.error && <p className="rounded-[3px] bg-[hsl(var(--theme-muted-background-1))] px-3 py-2 text-[12px] text-[hsl(var(--theme-destructive-text-1))]">{parsed.error}</p>}

          {parsed.rows.length > 0 && (
            <>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-muted-foreground">
                <span className="text-foreground">{parsed.rows.length} rows read</span>
                <span>{includedRows.length} selected</span>
                {parsed.rows.length - validRows.length > 0 && <span className="text-[hsl(var(--theme-destructive-text-1))]">{parsed.rows.length - validRows.length} need fixing</span>}
                {duplicateCount > 0 && <span className="text-[hsl(var(--theme-foreground-text-1))]">{duplicateCount} already in the library</span>}
              </div>

              <PolicyImportPreview
                rows={parsed.rows}
                included={new Set(includedRows.map((r) => r.index))}
                onToggle={toggle}
              />

              {duplicateCount > 0 && (
                <div className="rounded-lg border border-border bg-card px-3 py-2.5">
                  <p className="text-[11.5px] font-medium text-foreground">Matching policy codes</p>
                  <div className="mt-1.5 space-y-1.5 text-[11.5px] text-foreground">
                    <label className="flex items-center gap-2">
                      <input type="radio" name="duplicate-mode" checked={mode === 'update'} onChange={() => setMode('update')} className="accent-[hsl(var(--primary))]" />
                      Update the existing policy with the row's values
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="radio" name="duplicate-mode" checked={mode === 'skip'} onChange={() => setMode('skip')} className="accent-[hsl(var(--primary))]" />
                      Keep the existing policy and skip the row
                    </label>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border px-5 py-3">
          <p className="text-[11px] text-muted-foreground">Rows with errors are never saved.</p>
          <div className="flex items-center gap-2">
            <button onClick={() => onOpenChange(false)} className="rounded-[3px] border border-border px-3 py-1.5 text-[12px] text-foreground hover:bg-muted">
              Cancel
            </button>
            <button
              onClick={runImport}
              disabled={busy || !includedRows.length}
              className="inline-flex items-center gap-1.5 rounded-[3px] bg-primary px-3.5 py-1.5 text-[12px] font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              <FileUp className="h-3.5 w-3.5" />
              {busy ? 'Importing…' : `Import ${includedRows.length} ${includedRows.length === 1 ? 'policy' : 'policies'}`}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}