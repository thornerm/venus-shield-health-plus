import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowUpRight, Clock } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import StatusPill from '@/components/StatusPill';
import { fmtDate, daysUntil } from '@/lib/format';
import { STATUS_TONE } from '@/components/StatusPill';
import { useAuth } from '@/lib/AuthContext';

export default function QuestionnaireList({ questionnaires, answerCount, onNew }) {
  const { user } = useAuth();
  const canSeeValue = (q) => user?.role === 'admin' || (!!user?.id && q.created_by_id === user.id);
  const showDealColumn = questionnaires.some(canSeeValue);
  const live = questionnaires.filter((q) => ['intake', 'in_progress'].includes(q.status));
  const answered = questionnaires.reduce((s, q) => s + (q.answered_count || 0), 0);
  const totalQuestions = questionnaires.reduce((s, q) => s + (q.question_count || 0), 0);
  const nextDue = live
    .filter((q) => q.due_date)
    .sort((a, b) => new Date(a.due_date) - new Date(b.due_date))[0];

  return (
    <div>
      <PageHeader
        eyebrow="Inbound vendor review"
        title="Questionnaires"
        description="Hospital AI vendor assessments, parsed and matched against the shared answer library. The review window is the constraint; every answer needs a human gate before it leaves the workspace."
        actions={
          <button onClick={onNew} className="inline-flex items-center gap-2 rounded-[3px] bg-primary px-3.5 py-2 text-[12.5px] font-medium text-primary-foreground hover:opacity-90">
            New intake
          </button>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Live review windows" value={live.length} hint={nextDue ? `${nextDue.hospital_name} due in ${daysUntil(nextDue.due_date)} days` : 'None scheduled'} tone={nextDue && daysUntil(nextDue.due_date) <= 5 ? 'danger' : 'neutral'} />
        <StatCard label="Questions parsed" value={totalQuestions} hint={`${answered} answered across all instruments`} />
        <StatCard label="Answer library" value={answerCount} hint="Seeded from public questionnaires and pilot work" />
        <StatCard label="Fair use" value="3" suffix="/ month" hint="Retainer questionnaire support" />
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-[13px] font-medium text-foreground">Instruments</h2>
          <span className="text-[11px] text-muted-foreground">Original format retained for export</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr className="border-b border-border bg-muted text-left">
                {['Hospital / instrument', 'Status', 'Due', 'Parsed', 'Answered', 'Needs evidence', 'Needs input', ...(showDealColumn ? ['Deal value'] : []), ''].map((h) => (
                  <th key={h} className="px-4 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {questionnaires.map((q) => {
                const due = daysUntil(q.due_date);
                const urgent = due !== null && due >= 0 && due <= 5 && q.status === 'in_progress';
                return (
                  <tr key={q.id} className={`transition-colors hover:bg-muted ${urgent ? 'bg-[#FDF6F5]' : ''}`}>
                    <td className="px-4 py-3">
                      <Link to={`/questionnaires/${q.id}`} className="group flex items-start gap-1">
                        <div>
                          <p className="text-[12.5px] font-medium text-foreground group-hover:underline">{q.hospital_name}</p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">{q.title} · {q.source_format}</p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill tone={STATUS_TONE[q.status] || 'neutral'}>{q.status.replace('_', ' ')}</StatusPill>
                    </td>
                    <td className="px-4 py-3">
                      {q.due_date ? (
                        <span className={`inline-flex items-center gap-1 text-[11.5px] ${urgent ? 'text-[#B42318]' : 'text-muted-foreground'}`}>
                          <Clock className="h-3 w-3" /> {fmtDate(q.due_date)}
                          {due !== null && due >= 0 && <span className="font-mono text-[10.5px]">· {due}d</span>}
                        </span>
                      ) : (
                        <span className="text-[11.5px] text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11.5px] text-foreground">{q.parsed_count}/{q.question_count}</td>
                    <td className="px-4 py-3 font-mono text-[11.5px] text-[hsl(var(--theme-primary-text-1))]">{q.answered_count}</td>
                    <td className="px-4 py-3 font-mono text-[11.5px] text-[hsl(var(--theme-foreground-text-1))]">{q.needs_evidence_count}</td>
                    <td className="px-4 py-3 font-mono text-[11.5px] text-primary">{q.needs_input_count}</td>
                    {showDealColumn && (
                      <td className="px-4 py-3 font-mono text-[11.5px] text-foreground">
                        {canSeeValue(q) && q.deal_value ? `$${Number(q.deal_value).toLocaleString()}` : '—'}
                      </td>
                    )}
                    <td className="px-4 py-3 text-right">
                      <Link to={`/questionnaires/${q.id}`} className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground hover:text-foreground">
                        Open <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!questionnaires.length && <p className="px-4 py-10 text-center text-[12px] text-muted-foreground">No questionnaires yet.</p>}
      </div>

      <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-[hsl(var(--theme-ring-border-1))] bg-[hsl(var(--theme-muted-background-2))] px-4 py-3">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[hsl(var(--theme-foreground-text-1))]" />
        <p className="text-[11.5px] leading-relaxed text-[hsl(var(--theme-foreground-text-1))]">
          LLM-assisted drafting is beta. Suggestions are library-first and never auto-filled: the human review gate is enforced in the
          Module, and no answer is exported until a named reviewer approves it.
        </p>
      </div>
    </div>
  );
}