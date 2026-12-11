import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Sparkles, ShieldAlert, Check, FileSearch } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import StatusPill from '@/components/StatusPill';
import { CATEGORY_LABEL } from '@/lib/constants';

const input = 'w-full rounded-[3px] border border-border bg-white px-2.5 py-1.5 text-[12.5px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15';

export default function QuestionReviewDialog({ item, questionnaire, answers, evidence, open, onOpenChange, onSave, busy }) {
  const [text, setText] = useState('');
  const [drafting, setDrafting] = useState(false);
  const [ai, setAi] = useState(null);
  const [editing, setEditing] = useState(false);

  if (!item) return null;
  const matched = answers.find((a) => a.id === item.matched_answer_id);
  const current = editing ? text : item.answer_text;

  const startEdit = () => {
    setText(item.answer_text || '');
    setEditing(true);
  };

  const draft = async () => {
    setDrafting(true);
    setAi(null);
    try {
      const res = await base44.functions.invoke('suggestAnswer', {
        question: item.question_text,
        category: item.category,
        hospital: questionnaire?.hospital_name || '',
        candidates: answers.filter((a) => a.category === item.category).slice(0, 5).map((a) => a.answer_text),
      });
      setAi(res.data);
      setText(res.data.suggestion || '');
      setEditing(true);
    } catch (error) {
      setAi({
        error: error?.response?.data?.error || 'Drafting unavailable. Library match and manual drafting still work.',
      });
    } finally {
      setDrafting(false);
    }
  };

  const attachEvidence = (title) => {
    const refs = new Set(item.evidence_refs || []);
    if (refs.has(title)) refs.delete(title);
    else refs.add(title);
    onSave(item, { evidence_refs: Array.from(refs) }, { silent: true });
  };

  const evidenceForCategory = evidence.filter((e) => (e.requirement_refs || []).length).slice(0, 10);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto border-border p-0 sm:max-w-2xl">
        <DialogHeader className="border-b border-border px-5 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">Q{item.number}</span>
            <StatusPill tone="accent">{CATEGORY_LABEL[item.category]}</StatusPill>
            <StatusPill tone={item.status === 'answered' ? 'ok' : item.status === 'needs_evidence' ? 'warning' : item.status === 'needs_input' ? 'info' : 'neutral'}>
              {item.status.replace('_', ' ')}
            </StatusPill>
            {item.confidence > 0 && <span className="font-mono text-[10.5px] text-muted-foreground">match {Math.round(item.confidence * 100)}%</span>}
          </div>
          <DialogTitle className="mt-1.5 text-[13.5px] font-medium leading-relaxed text-foreground">{item.question_text}</DialogTitle>
          <DialogDescription className="text-[11px] text-muted-foreground">{item.section}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-5 py-4">
          {matched && (
            <section className="rounded-[3px] border border-border bg-muted px-3 py-2.5">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                  <FileSearch className="h-3.5 w-3.5" /> Library match
                </p>
                <StatusPill tone={matched.source === 'pilot' ? 'accent' : 'neutral'}>{matched.source.replace('_', ' ')}</StatusPill>
              </div>
              <p className="mt-1 text-[11.5px] leading-relaxed text-foreground">{matched.answer_text}</p>
              <p className="mt-1 text-[10.5px] text-muted-foreground">
                Requirements: {(matched.requirements || []).join(' · ') || '—'} · reused {matched.reuse_count}× · reviewed {matched.last_reviewed_date}
              </p>
            </section>
          )}

          <section>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Response</p>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={draft}
                  disabled={drafting}
                  className="inline-flex items-center gap-1.5 rounded-[3px] border border-border px-2 py-1 text-[11px] text-foreground hover:bg-muted disabled:opacity-50"
                >
                  <Sparkles className="h-3 w-3" /> {drafting ? 'Drafting…' : 'Draft with Bedrock'}
                </button>
                {!editing && (
                  <button onClick={startEdit} className="rounded-[3px] border border-border px-2 py-1 text-[11px] text-foreground hover:bg-muted">
                    Edit
                  </button>
                )}
              </div>
            </div>

            {ai?.review_required && (
              <div className="mb-2 flex items-start gap-2 rounded-[3px] border border-[hsl(var(--theme-ring-border-1))] bg-[hsl(var(--theme-muted-background-2))] px-2.5 py-2">
                <ShieldAlert className="mt-0.5 h-3 w-3 shrink-0 text-[hsl(var(--theme-foreground-text-1))]" />
                <div>
                  <p className="text-[11px] font-medium text-[hsl(var(--theme-foreground-text-1))]">Suggestion only — human review required</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#8A4B12]/85">{ai.rationale}</p>
                  {ai.evidence_note && <p className="mt-0.5 text-[10.5px] text-[#8A4B12]/80">Evidence: {ai.evidence_note}</p>}
                  <p className="mt-0.5 font-mono text-[10px] text-[#8A4B12]/70">{ai.model_route} · confidence {Math.round((ai.confidence || 0) * 100)}%</p>
                </div>
              </div>
            )}
            {ai?.error && <p className="mb-2 text-[11px] text-[hsl(var(--theme-destructive-text-1))]">{ai.error}</p>}

            {editing ? (
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={7}
                className={input}
                placeholder="Write the response in first person plural, factual and specific."
              />
            ) : (
              <p className="min-h-[60px] rounded-[3px] border border-border bg-white px-3 py-2 text-[12px] leading-relaxed text-foreground">
                {current || <span className="text-muted-foreground">No response yet. Draft or paste one, then approve it as a named reviewer.</span>}
              </p>
            )}
          </section>

          <section>
            <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Attach evidence</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {evidenceForCategory.map((e) => {
                const on = (item.evidence_refs || []).includes(e.title);
                return (
                  <button
                    key={e.id}
                    onClick={() => attachEvidence(e.title)}
                    className={`rounded-[3px] border px-2 py-1 text-[10.5px] transition-colors ${on ? 'border-primary/20 bg-accent text-primary' : 'border-border text-muted-foreground hover:text-foreground'}`}
                  >
                    {e.title.length > 44 ? `${e.title.slice(0, 44)}…` : e.title}
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3">
          <div className="flex gap-1.5">
            <button
              disabled={busy}
              onClick={() => onSave(item, { status: 'needs_input', answer_text: current, review_state: 'draft' })}
              className="rounded-[3px] border border-border px-2.5 py-1.5 text-[11.5px] text-foreground hover:bg-muted"
            >
              Needs input
            </button>
            <button
              disabled={busy}
              onClick={() => onSave(item, { status: 'needs_evidence', answer_text: current, review_state: 'suggested' })}
              className="rounded-[3px] border border-border px-2.5 py-1.5 text-[11.5px] text-foreground hover:bg-muted"
            >
              Needs evidence
            </button>
          </div>
          <button
            disabled={busy || !current.trim()}
            onClick={() => {
              const rationale = ai?.rationale || item.ai_rationale;
              onSave(item, {
                status: 'answered',
                answer_text: current,
                review_state: 'human_approved',
                reviewer: 'Dana Whitfield',
                confidence: ai?.confidence || item.confidence,
                ...(rationale ? { ai_rationale: rationale } : {}),
              });
            }}
            className="inline-flex items-center gap-1.5 rounded-[3px] bg-primary px-3 py-1.5 text-[12px] font-medium text-white disabled:opacity-40"
          >
            <Check className="h-3.5 w-3.5" /> Approve as answered
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}