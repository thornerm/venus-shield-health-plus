import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, RefreshCw } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import StatusPill from '@/components/StatusPill';
import EmptyState from '@/components/EmptyState';
import AddAnswerDialog from '@/components/answers/AddAnswerDialog';
import { CATEGORY_LABEL, CATEGORY_TONE } from '@/lib/constants';
import { fmtDate, isoDate } from '@/lib/format';
import { listAll } from '@/lib/listAll';

const SOURCE_LABEL = {
  seed_public: 'public questionnaires',
  pilot: 'pilot work',
  redacted_questionnaire: 'redacted questionnaire',
  manual: 'manual',
};

export default function AnswerLibrary() {
  const { toast } = useToast();
  const [answers, setAnswers] = useState([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [expanded, setExpanded] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const a = await listAll(base44.entities.Answer);
    setAnswers(a);
    setLoading(false);
  }, []);

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return answers.filter((a) => {
      const inCategory = category === 'all' || a.category === category;
      const inQuery = !q || `${a.question} ${a.answer_text}`.toLowerCase().includes(q);
      return inCategory && inQuery;
    });
  }, [answers, query, category]);

  const stats = useMemo(
    () => ({
      total: answers.length,
      reused: answers.reduce((s, a) => s + (a.reuse_count || 0), 0),
      refresh: answers.filter((a) => a.status === 'needs_refresh').length,
      redacted: answers.filter((a) => a.source === 'redacted_questionnaire').length,
    }),
    [answers]
  );

  const addAnswer = async (form) => {
    setBusy(true);
    await base44.entities.Answer.create({
      ...form,
      requirements: form.requirements,
      evidence_refs: form.evidence_refs,
      source: 'manual',
      last_reviewed_date: isoDate(),
      reuse_count: 0,
      status: 'active',
    });
    await load();
    setBusy(false);
    setAddOpen(false);
    toast({ title: 'Answer added', description: 'Available to intake matching immediately.' });
  };

  const toggleRefresh = async (answer) => {
    setBusy(true);
    await base44.entities.Answer.update(answer.id, {
      status: answer.status === 'needs_refresh' ? 'active' : 'needs_refresh',
      last_reviewed_date: isoDate(),
    });
    await load();
    setBusy(false);
    toast({
      title: answer.status === 'needs_refresh' ? 'Answer reactivated' : 'Flagged for refresh',
      description: answer.question.slice(0, 80),
    });
  };

  if (loading) return <div className="py-20 text-center text-[12px] text-muted-foreground">Loading the answer library…</div>;

  return (
    <div>
      <PageHeader
        eyebrow="Questionnaire Answer Library"
        title="Answer library"
        description="Reusable answers mapped to requirements and evidence. Library-first matching keeps every questionnaire cheaper to answer without letting a machine speak for the client."
        actions={
          <button onClick={() => setAddOpen(true)} className="inline-flex items-center gap-2 rounded-[3px] bg-primary px-3.5 py-2 text-[12.5px] font-medium text-primary-foreground hover:opacity-90">
            <Plus className="h-3.5 w-3.5" /> Add answer
          </button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Answers" value={stats.total} hint="Target: 150 seeded from public instruments and pilots" />
        <StatCard label="Reuses to date" value={stats.reused} hint="Each reuse removes a question from the critical path" />
        <StatCard label="Redacted questionnaires" value={stats.redacted} hint="Pilot artifacts, PHI removed before entry" />
        <StatCard label="Needs refresh" value={stats.refresh} tone={stats.refresh ? 'warn' : 'ok'} hint="Reviewed at each retainer cycle" />
      </div>

      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search question patterns and answers"
            className="w-full rounded-[3px] border border-border bg-card py-1.5 pl-8 pr-2.5 text-[12px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setCategory('all')}
            className={`rounded-[3px] px-2.5 py-1.5 text-[11.5px] ${category === 'all' ? 'bg-primary text-primary-foreground' : 'border border-border bg-card text-muted-foreground'}`}
          >
            All
          </button>
          {Object.entries(CATEGORY_LABEL).map(([k, v]) => (
            <button
              key={k}
              onClick={() => setCategory(k)}
              className={`rounded-[3px] px-2.5 py-1.5 text-[11.5px] ${category === k ? 'bg-primary text-primary-foreground' : 'border border-border bg-card text-muted-foreground hover:text-foreground'}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {!filtered.length ? (
        <EmptyState title="No answers match" description="Clear the search or add a new library answer." />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <ul className="divide-y divide-border">
            {filtered.map((a) => {
              const open = expanded === a.id;
              return (
                <li key={a.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <button onClick={() => setExpanded(open ? null : a.id)} className="min-w-0 flex-1 text-left">
                      <p className="text-[12.5px] font-medium leading-snug text-foreground">{a.question}</p>
                      <p className={`mt-1 text-[12px] leading-relaxed text-muted-foreground ${open ? '' : 'line-clamp-2'}`}>{a.answer_text}</p>
                    </button>
                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      <StatusPill tone={CATEGORY_TONE[a.category]}>{CATEGORY_LABEL[a.category]}</StatusPill>
                      <StatusPill tone={a.status === 'active' ? 'ok' : 'warning'}>{a.status === 'active' ? 'active' : 'refresh'}</StatusPill>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] text-muted-foreground">
                    <span>{SOURCE_LABEL[a.source] || a.source}</span>
                    <span>reused {a.reuse_count}×</span>
                    <span>reviewed {fmtDate(a.last_reviewed_date)}</span>
                    {a.requirements?.length > 0 && <span className="font-mono">{a.requirements.join(' · ')}</span>}
                    {a.evidence_refs?.length > 0 && <span className="font-mono">evidence {a.evidence_refs.join(' ')}</span>}
                    <button
                      onClick={() => toggleRefresh(a)}
                      disabled={busy}
                      className="ml-auto inline-flex items-center gap-1 text-muted-foreground hover:text-foreground disabled:opacity-40"
                    >
                      <RefreshCw className="h-3 w-3" /> {a.status === 'active' ? 'Flag for refresh' : 'Mark reviewed'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
        Library seeding is a deliverable: public hospital AI questionnaires plus at least five redacted instruments from discovery
        interviews. Answers are compliance documentation, not legal advice.
      </p>

      <AddAnswerDialog open={addOpen} onOpenChange={setAddOpen} onCreate={addAnswer} busy={busy} />
    </div>
  );
}