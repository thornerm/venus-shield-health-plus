import { CheckCircle2, Circle } from 'lucide-react';
import StatusPill from '@/components/StatusPill';

export default function AssignedQuestionnaire({ questionnaire, items }) {
  if (!questionnaire) {
    return <div className="rounded-lg border border-border bg-card p-4 text-[12.5px] text-muted-foreground">No questionnaire has been assigned yet.</div>;
  }
  const covered = new Set(items.flatMap((i) => i.requirement_refs || []));
  const required = questionnaire.required_requirements || [];

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Assigned questionnaire</p>
          <p className="mt-1 text-[15px] font-semibold text-foreground">{questionnaire.title}</p>
          <p className="text-[12px] text-muted-foreground">{questionnaire.hospital_name}</p>
        </div>
        <div className="text-right">
          {questionnaire.due_date && <StatusPill tone="warning">Due {questionnaire.due_date}</StatusPill>}
        </div>
      </div>
      {required.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
            Evidence required ({required.filter((r) => covered.has(r)).length} of {required.length} covered)
          </p>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {required.map((r) => (
              <div key={r} className="flex items-center gap-2 text-[12px]">
                {covered.has(r) ? <CheckCircle2 className="h-4 w-4 text-primary" /> : <Circle className="h-4 w-4 text-muted-foreground" />}
                <span className="font-mono text-[11.5px]">{r}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}