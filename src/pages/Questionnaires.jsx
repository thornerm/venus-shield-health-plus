import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import QuestionnaireList from '@/components/questionnaires/QuestionnaireList';
import IntakeDialog from '@/components/questionnaires/IntakeDialog';
import { recount } from '@/lib/questionnaire';
import { pushToSheet } from '@/lib/sheetsSync';
import { listAll } from '@/lib/listAll';

export default function Questionnaires() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [questionnaires, setQuestionnaires] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [q, a] = await Promise.all([
      listAll(base44.entities.Questionnaire),
      listAll(base44.entities.Answer),
    ]);
    setQuestionnaires(q.slice().sort((x, y) => new Date(y.received_date || 0) - new Date(x.received_date || 0)));
    setAnswers(a);
    setLoading(false);
  }, []);

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, [load]);

  const handleImport = async ({ questionnaire, rows }) => {
    setBusy(true);
    const items = rows.map((r) => ({
      number: r.number,
      section: r.section,
      question_text: r.question_text,
      category: r.category,
      status: r.status,
      answer_text: r.answer ? r.answer.answer_text : '',
      matched_answer_id: r.answer ? r.answer.id : '',
      confidence: r.confidence,
      review_state: r.answer ? 'suggested' : 'draft',
      evidence_refs: r.answer ? r.answer.evidence_refs || [] : [],
      reviewer: '',
    }));
    const counts = recount(items);
    const created = await base44.entities.Questionnaire.create({ ...questionnaire, ...counts });

    await base44.entities.QuestionItem.bulkCreate(items.map((i) => ({ ...i, questionnaire_id: created.id })));
    pushToSheet('questionnaire', created.id);

    const usage = {};
    rows.forEach((r) => {
      if (r.answer) usage[r.answer.id] = (usage[r.answer.id] || 0) + 1;
    });
    const touched = Object.entries(usage);
    if (touched.length) {
      await base44.entities.Answer.bulkUpdate(
        touched.map(([id, n]) => ({ id, reuse_count: (answers.find((a) => a.id === id)?.reuse_count || 0) + n }))
      );
    }

    await load();
    setBusy(false);
    setIntakeOpen(false);
    toast({ title: 'Questionnaire imported', description: `${rows.length} questions parsed · ${counts.answered_count} matched to the library.` });
    navigate(`/questionnaires/${created.id}`);
  };

  if (loading) return <div className="py-20 text-center text-[12px] text-muted-foreground">Loading questionnaires…</div>;

  return (
    <>
      <QuestionnaireList questionnaires={questionnaires} answerCount={answers.length} onNew={() => setIntakeOpen(true)} />
      <IntakeDialog
        open={intakeOpen}
        onOpenChange={setIntakeOpen}
        answers={answers}
        onImport={handleImport}
        busy={busy}
      />
    </>
  );
}