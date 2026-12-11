import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, FileText, Filter } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import StatusPill from '@/components/StatusPill';
import QuestionReviewDialog from '@/components/questionnaires/QuestionReviewDialog';
import DecisionDialog from '@/components/questionnaires/DecisionDialog';
import { CATEGORY_LABEL, CATEGORY_TONE } from '@/lib/constants';
import { daysUntil, downloadCsv, fmtDate, isoDate } from '@/lib/format';
import { recount, exportRows } from '@/lib/questionnaire';
import { pushToSheet } from '@/lib/sheetsSync';
import { listAll } from '@/lib/listAll';
import { useAuth } from '@/lib/AuthContext';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'answered', label: 'Answered' },
  { key: 'needs_evidence', label: 'Needs evidence' },
  { key: 'needs_input', label: 'Needs input' },
  { key: 'unmatched', label: 'Unmatched' },
];

export default function QuestionnaireDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const [questionnaire, setQuestionnaire] = useState(null);
  const [items, setItems] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [evidence, setEvidence] = useState([]);
  const [tab, setTab] = useState('all');
  const [category, setCategory] = useState('all');
  const [selected, setSelected] = useState(null);
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [q, i, a, e] = await Promise.all([
      listAll(base44.entities.Questionnaire),
      base44.entities.QuestionItem.filter({ questionnaire_id: id }),
      listAll(base44.entities.Answer),
      listAll(base44.entities.EvidenceItem),
    ]);
    setQuestionnaire(q.find((x) => x.id === id) || null);
    setItems(i);
    setAnswers(a);
    setEvidence(e);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, [load]);

  const counts = useMemo(() => recount(items), [items]);
  const filtered = useMemo(
    () =>
      items
        .filter((i) => (tab === 'all' ? true : i.status === tab))
        .filter((i) => (category === 'all' ? true : i.category === category))
        .sort((a, b) => Number(a.number) - Number(b.number)),
    [items, tab, category]
  );

  const saveItem = async (item, patch) => {
    setBusy(true);
    await base44.entities.QuestionItem.update(item.id, patch);
    const fresh = await base44.entities.QuestionItem.filter({ questionnaire_id: id });
    setItems(fresh);
    await base44.entities.Questionnaire.update(id, recount(fresh));
    pushToSheet('questionnaire', id);
    setSelected((prev) => (prev ? { ...prev, ...patch } : prev));
    setBusy(false);
    if (!patch.evidence_refs) {
      setSelected(null);
      toast({ title: 'Question updated', description: 'Counts refreshed on the intake summary.' });
    }
  };

  const logOutcome = async (outcome, notes) => {
    setBusy(true);
    await base44.entities.DealOutcome.create({
      questionnaire_id: id,
      hospital_name: questionnaire.hospital_name,
      outcome,
      decided_date: isoDate(),
      ...(questionnaire.deal_value != null ? { deal_value: questionnaire.deal_value } : {}),
      days_to_pack: null,
      sprint_name: 'S-05 Bayview',
      notes,
    });
    await base44.entities.Questionnaire.update(id, { status: outcome });
    pushToSheet('questionnaire', id);
    base44.analytics.track({ eventName: 'questionnaire_submitted' });
    setDecisionOpen(false);
    await load();
    setBusy(false);
    toast({ title: 'Outcome logged', description: `${questionnaire.hospital_name} · ${outcome.replace('_', ' ')}.` });
  };

  if (loading) return <div className="py-20 text-center text-[12px] text-muted-foreground">Loading the instrument…</div>;
  if (!questionnaire) return <div className="py-20 text-center text-[12px] text-muted-foreground">Questionnaire not found.</div>;

  const due = daysUntil(questionnaire.due_date);
  const canSeeDeal = user?.role === 'admin' || (!!user?.id && questionnaire.created_by_id === user.id);
  const coverage = questionnaire.question_count ? Math.round((counts.answered_count / counts.question_count) * 100) : 0;

  return (
    <div>
      <Link to="/questionnaires" className="mb-4 inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3 w-3" /> All questionnaires
      </Link>

      <div className="mb-6 flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <StatusPill tone={questionnaire.status === 'approved' ? 'ok' : questionnaire.status === 'in_progress' ? 'info' : 'warning'}>
              {questionnaire.status.replace('_', ' ')}
            </StatusPill>
            <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">{questionnaire.source_format} original preserved</span>
            {due !== null && (
              <span className={`rounded-[3px] px-1.5 py-0.5 text-[10.5px] font-medium ring-1 ${due <= 5 ? 'bg-[#FDF0EE] text-[#912018] ring-[#F2C7C2]' : 'bg-[#FDF3E7] text-[#8A4B12] ring-[#F2D9BE]'}`}>
                {due} days to deadline · {fmtDate(questionnaire.due_date)}
              </span>
            )}
          </div>
          <h1 className="font-display text-[30px] leading-[1.1] tracking-[-0.015em] text-foreground">{questionnaire.hospital_name}</h1>
          <p className="mt-1.5 text-[12.5px] text-muted-foreground">
            {questionnaire.title} · {counts.question_count} questions
            {canSeeDeal && questionnaire.deal_value ? ` · $${Number(questionnaire.deal_value).toLocaleString()} ARR at stake` : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => downloadCsv(exportRows(items), `${questionnaire.hospital_name.replace(/\s+/g, '-').toLowerCase()}-responses.csv`)}
            className="inline-flex items-center gap-2 rounded-[3px] border border-border bg-card px-3.5 py-2 text-[12.5px] font-medium text-foreground hover:bg-muted"
          >
            <Download className="h-3.5 w-3.5" /> Export original format
          </button>
          <button onClick={() => setDecisionOpen(true)} className="inline-flex items-center gap-2 rounded-[3px] bg-primary px-3.5 py-2 text-[12.5px] font-medium text-primary-foreground hover:opacity-90">
            Log decision
          </button>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="rounded-lg border border-border bg-card p-4 lg:col-span-2">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-[12.5px] font-medium text-foreground">Intake preview</h2>
              <p className="mt-0.5 text-[11px] text-muted-foreground">Questions detected, matched, needing evidence or needing policy.</p>
            </div>
            <span className="font-mono text-[13px] text-foreground">{coverage}%</span>
          </div>
          <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-secondary">
            {[
              { v: counts.answered_count, c: 'bg-[#067647]' },
              { v: counts.needs_evidence_count, c: 'bg-[#B54708]' },
              { v: counts.needs_input_count, c: 'bg-primary' },
              { v: counts.unmatched_count, c: 'bg-[#98A2B3]' },
            ].map((b, i) => (
              <div key={i} className={b.c} style={{ width: `${counts.question_count ? (b.v / counts.question_count) * 100 : 0}%` }} />
            ))}
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-2 sm:grid-cols-4">
            {[
              ['Answered', counts.answered_count, 'text-[#067647]'],
              ['Needs evidence', counts.needs_evidence_count, 'text-[#8A4B12]'],
              ['Needs input', counts.needs_input_count, 'text-primary'],
              ['Unmatched', counts.unmatched_count, 'text-muted-foreground'],
            ].map(([label, value, tone]) => (
              <div key={label} className="border-b border-dashed border-border pb-1.5">
                <dt className="text-[10.5px] uppercase tracking-[0.08em] text-muted-foreground">{label}</dt>
                <dd className={`mt-0.5 font-mono text-[17px] ${tone}`}>{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[10.5px] text-muted-foreground">
            Parsed {counts.parsed_count} of {questionnaire.question_count} rows ({Math.round((counts.parsed_count / Math.max(1, questionnaire.question_count)) * 100)}%). Every exported answer carries its reviewer.
          </p>
        </section>

        <section className="rounded-lg border border-border bg-card p-4">
          <h2 className="text-[12.5px] font-medium text-foreground">Review gate</h2>
          <ul className="mt-2 space-y-2 text-[11.5px] leading-relaxed text-muted-foreground">
            <li className="flex gap-2">
              <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-[hsl(var(--theme-primary-background-1))]" />
              Library matches are pre-written and reusable; they still require a named reviewer.
            </li>
            <li className="flex gap-2">
              <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-[hsl(var(--theme-accent-background-3))]" />
              Bedrock drafts are suggestions. Approving one is a separate, logged action.
            </li>
            <li className="flex gap-2">
              <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-primary" />
              Needs-input items route to the CTO for evidence supply, not to the consultant.
            </li>
          </ul>
          <div className="mt-3 rounded-[3px] bg-muted px-2.5 py-2">
            <p className="text-[10.5px] text-muted-foreground">Instrument opened</p>
            <p className="mt-0.5 text-[11.5px] text-foreground">{fmtDate(questionnaire.received_date)} · due {fmtDate(questionnaire.due_date)}</p>
          </div>
        </section>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {TABS.map((t) => {
          const n = t.key === 'all' ? items.length : items.filter((i) => i.status === t.key).length;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`rounded-[3px] px-2.5 py-1.5 text-[11.5px] transition-colors ${tab === t.key ? 'bg-primary text-primary-foreground' : 'border border-border bg-card text-muted-foreground hover:text-foreground'}`}
            >
              {t.label} <span className={`ml-1 font-mono text-[10.5px] ${tab === t.key ? 'text-white/60' : 'text-muted-foreground/70'}`}>{n}</span>
            </button>
          );
        })}
        <div className="ml-auto flex items-center gap-1.5 text-muted-foreground">
          <Filter className="h-3 w-3" />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-[3px] border border-border bg-card px-2 py-1 text-[11.5px] text-foreground outline-none"
          >
            <option value="all">All categories</option>
            {Object.entries(CATEGORY_LABEL).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px]">
            <thead>
              <tr className="border-b border-border bg-muted text-left">
                {['#', 'Question', 'Category', 'Status', 'Match', 'Reviewer', ''].map((h) => (
                  <th key={h} className="px-4 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((item) => (
                <tr key={item.id} onClick={() => setSelected(item)} className="cursor-pointer transition-colors hover:bg-muted">
                  <td className="px-4 py-2.5 align-top font-mono text-[11px] text-muted-foreground">{item.number}</td>
                  <td className="max-w-[420px] px-4 py-2.5 align-top">
                    <p className="line-clamp-2 text-[12px] leading-snug text-foreground">{item.question_text}</p>
                    <p className="mt-0.5 text-[10.5px] text-muted-foreground">{item.section}</p>
                  </td>
                  <td className="px-4 py-2.5 align-top">
                    <StatusPill tone={CATEGORY_TONE[item.category]}>{CATEGORY_LABEL[item.category]}</StatusPill>
                  </td>
                  <td className="px-4 py-2.5 align-top">
                    <StatusPill tone={item.status === 'answered' ? 'ok' : item.status === 'needs_evidence' ? 'warning' : item.status === 'needs_input' ? 'info' : 'neutral'}>
                      {item.status.replace('_', ' ')}
                    </StatusPill>
                  </td>
                  <td className="px-4 py-2.5 align-top font-mono text-[11px] text-muted-foreground">
                    {item.confidence ? `${Math.round(item.confidence * 100)}%` : '—'}
                  </td>
                  <td className="px-4 py-2.5 align-top text-[11.5px] text-muted-foreground">
                    {item.review_state === 'human_approved' ? item.reviewer || 'approved' : item.matched_answer_id ? 'suggested' : '—'}
                  </td>
                  <td className="px-4 py-2.5 align-top text-right text-[11px] text-muted-foreground">
                    <FileText className="ml-auto h-3.5 w-3.5" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!filtered.length && <p className="px-4 py-10 text-center text-[12px] text-muted-foreground">No questions match this filter.</p>}
      </div>

      <QuestionReviewDialog
        item={selected}
        questionnaire={questionnaire}
        answers={answers}
        evidence={evidence}
        open={!!selected}
        busy={busy}
        onOpenChange={(v) => !v && setSelected(null)}
        onSave={saveItem}
      />
      <DecisionDialog
        questionnaire={questionnaire}
        open={decisionOpen}
        onOpenChange={setDecisionOpen}
        onSubmit={logOutcome}
        busy={busy}
      />
    </div>
  );
}