import { useMemo, useRef, useState } from 'react';
import { AlertCircle, ClipboardPaste, FileUp, Upload } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import StatusPill from '@/components/StatusPill';
import { parseRows, categorize, matchLibrary } from '@/lib/intake';
import { CATEGORY_LABEL } from '@/lib/constants';
import { isoDate } from '@/lib/format';

const input = 'w-full rounded-[3px] border border-border bg-white px-2.5 py-1.5 text-[12.5px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15';
const label = 'mb-1 block text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground';

const SAMPLE = `No\tSection\tQuestion
1\tData governance\tDescribe the categories of PHI the solution receives and stores.
2\tModel lifecycle\tHow do you version prompts and track changes to agent instructions?
3\tHuman oversight\tWho reviews AI output before it influences patient care?
4\tSecurity\tDescribe your encryption at rest and in transit controls.
5\tIncident response\tWhat is your breach notification timeline to the covered entity?`;

export default function IntakeDialog({ open, onOpenChange, answers, onImport, busy }) {
  const [meta, setMeta] = useState({ hospital_name: '', title: '', due_date: '', deal_value: '', source_format: 'XLSX' });
  const [raw, setRaw] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileError, setFileError] = useState('');
  const fileRef = useRef(null);

  const rows = useMemo(() => parseRows(raw), [raw]);

  const preview = useMemo(
    () =>
      rows.map((r) => {
        const category = categorize(r.question_text);
        const { answer, confidence } = matchLibrary(r.question_text, answers.filter((a) => a.category === category));
        const status = !answer ? 'unmatched' : confidence >= 0.65 ? 'answered' : confidence >= 0.4 ? 'needs_evidence' : 'unmatched';
        return { ...r, category, answer, confidence, status };
      }),
    [rows, answers]
  );

  const counts = {
    detected: preview.length,
    matched: preview.filter((p) => p.answer).length,
    evidence: preview.filter((p) => p.status === 'needs_evidence').length,
    policy: preview.filter((p) => p.status === 'unmatched').length,
  };

  const readFile = async (file) => {
    setFileError('');
    setFileName(file.name);
    if (/\.(xlsx|xls|pdf)$/i.test(file.name)) {
      setFileError('XLSX and PDF are processed by the intake desk. Export the question column to CSV, or paste the rows below — the parse preview is identical.');
      return;
    }
    const text = await file.text();
    setRaw(text);
  };

  const submit = async () => {
    if (!meta.hospital_name.trim() || !preview.length) return;
    await onImport({
      questionnaire: {
        title: meta.title || 'AI vendor assessment',
        hospital_name: meta.hospital_name,
        received_date: isoDate(),
        due_date: meta.due_date || null,
        deal_value: Number(meta.deal_value) || 0,
        source_format: meta.source_format,
        status: 'in_progress',
      },
      rows: preview,
    });
    setMeta({ hospital_name: '', title: '', due_date: '', deal_value: '', source_format: 'XLSX' });
    setRaw('');
    setFileName('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto border-border p-0 sm:max-w-2xl">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="text-[14px] font-medium text-foreground">Questionnaire intake</DialogTitle>
          <DialogDescription className="text-[11.5px] leading-relaxed text-muted-foreground">
            Upload the hospital's sheet or paste its rows. The preview shows detected, matched, evidence and policy counts before
            anything is written.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-5 py-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={label}>Hospital / health system</label>
              <input value={meta.hospital_name} onChange={(e) => setMeta({ ...meta, hospital_name: e.target.value })} placeholder="Bayview Health" className={input} />
            </div>
            <div>
              <label className={label}>Assessment title</label>
              <input value={meta.title} onChange={(e) => setMeta({ ...meta, title: e.target.value })} placeholder="AI vendor assessment — Q4" className={input} />
            </div>
            <div>
              <label className={label}>Due date</label>
              <input type="date" value={meta.due_date} onChange={(e) => setMeta({ ...meta, due_date: e.target.value })} className={input} />
            </div>
            <div>
              <label className={label}>Deal value (USD)</label>
              <input value={meta.deal_value} onChange={(e) => setMeta({ ...meta, deal_value: e.target.value })} placeholder="180000" className={input} />
            </div>
          </div>

          <div className="rounded-[3px] border border-dashed border-border bg-muted px-3 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-[3px] border border-border bg-white px-2.5 py-1.5 text-[11.5px] text-foreground hover:bg-muted"
              >
                <Upload className="h-3.5 w-3.5" /> Choose file
              </button>
              <span className="text-[11px] text-muted-foreground">{fileName || 'CSV, TSV, XLSX or PDF'}</span>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,.tsv,.txt,.xlsx,.xls,.pdf"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0])}
              />
              <span className="ml-auto inline-flex items-center gap-1 text-[10.5px] text-muted-foreground">
                <FileUp className="h-3 w-3" /> Export preserves the original column order
              </span>
            </div>
            {fileError && (
              <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-snug text-[hsl(var(--theme-foreground-text-1))]">
                <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" /> {fileError}
              </p>
            )}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className={label}>Or paste rows</label>
              <button onClick={() => setRaw(SAMPLE)} className="inline-flex items-center gap-1 text-[10.5px] text-muted-foreground hover:text-foreground">
                <ClipboardPaste className="h-3 w-3" /> Use sample
              </button>
            </div>
            <textarea
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              rows={6}
              placeholder={'No\tSection\tQuestion\n1\tData governance\t…'}
              className="w-full rounded-[3px] border border-border bg-white px-2.5 py-2 font-mono text-[11.5px] leading-relaxed text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>

          {preview.length > 0 && (
            <div className="rounded-[3px] border border-border">
              <div className="flex flex-wrap items-center gap-2 border-b border-border bg-muted px-3 py-2">
                <span className="text-[11.5px] text-foreground"><span className="font-mono">{counts.detected}</span> questions detected</span>
                <StatusPill tone="ok">{counts.matched} matched</StatusPill>
                <StatusPill tone="warning">{counts.evidence} need evidence</StatusPill>
                <StatusPill tone="neutral">{counts.policy} need policy</StatusPill>
              </div>
              <ul className="max-h-44 divide-y divide-border overflow-y-auto">
                {preview.slice(0, 8).map((p) => (
                  <li key={p.number} className="flex items-start gap-2 px-3 py-1.5">
                    <span className="mt-0.5 w-5 shrink-0 font-mono text-[10px] text-muted-foreground">{p.number}</span>
                    <span className="min-w-0 flex-1 truncate text-[11.5px] text-foreground">{p.question_text}</span>
                    <span className="shrink-0 text-[10px] text-muted-foreground">{CATEGORY_LABEL[p.category]}</span>
                  </li>
                ))}
              </ul>
              {preview.length > 8 && <p className="px-3 py-1.5 text-[10.5px] text-muted-foreground">+{preview.length - 8} more rows</p>}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3">
          <p className="text-[10.5px] text-muted-foreground">Every suggested answer requires human review before export.</p>
          <div className="flex gap-2">
            <button onClick={() => onOpenChange(false)} className="rounded-[3px] px-3 py-1.5 text-[12px] text-muted-foreground">Cancel</button>
            <button
              onClick={submit}
              disabled={busy || !meta.hospital_name.trim() || !preview.length}
              className="rounded-[3px] bg-primary px-3.5 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40"
            >
              Import {preview.length || ''} questions
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}