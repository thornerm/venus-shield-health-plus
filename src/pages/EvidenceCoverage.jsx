import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, ClipboardList, Link2, ListTodo, Scale } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import StatusPill from '@/components/StatusPill';
import CoverageDetail from '@/components/coverage/CoverageDetail';
import { buildQuestionCoverage, buildRegulationCoverage, summarizeCoverage, COVERAGE_LABEL, COVERAGE_TONE } from '@/lib/evidenceCoverage';
import { fmtDate } from '@/lib/format';
import { listAll } from '@/lib/listAll';

const EMPTY = { requirements: [], questions: [], questionnaires: [], evidence: [], policies: [], bindings: [] };

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'missing', label: 'Missing' },
  { key: 'outdated', label: 'Outdated' },
  { key: 'unverified', label: 'Unverified' },
  { key: 'covered', label: 'Covered' },
];

export default function EvidenceCoverage() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('regulatory');
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const { toast } = useToast();

  const load = useCallback(async () => {
    const [requirements, questions, questionnaires, evidence, policies, bindings] = await Promise.all([
      listAll(base44.entities.RegulatoryItem),
      listAll(base44.entities.QuestionItem),
      listAll(base44.entities.Questionnaire),
      listAll(base44.entities.EvidenceItem),
      listAll(base44.entities.Policy),
      listAll(base44.entities.AgentPolicyBinding),
    ]);
    setData({ requirements, questions, questionnaires, evidence, policies, bindings });
  }, []);

  useEffect(() => {
    load().catch(() => setData(EMPTY));
  }, [load]);

  const regulationRows = useMemo(() => (data ? buildRegulationCoverage(data) : []), [data]);
  const questionRows = useMemo(() => (data ? buildQuestionCoverage(data) : []), [data]);

  const rows = tab === 'regulatory' ? regulationRows : questionRows;
  const summary = summarizeCoverage(rows);
  const visible = filter === 'all' ? rows : rows.filter((r) => r.status === filter);
  const countOf = (key) => (key === 'all' ? rows.length : rows.filter((r) => r.status === key).length);

  const syncMissing = async () => {
    const missing = rows.filter((r) => r.status === 'missing');
    if (!missing.length) return;
    setSyncing(true);
    try {
      const res = await base44.functions.invoke('syncMissingEvidenceToTasks', {
        items: missing.map((r) => ({
          title: `Evidence needed: ${r.title}`,
          notes: [
            r.reference,
            r.context,
            r.kind === 'regulatory' ? 'Regulatory requirement' : 'Questionnaire question',
            'Flagged as missing in Venus Shield evidence coverage.',
          ]
            .filter(Boolean)
            .join('\n'),
        })),
      });
      const { created = 0, skipped = 0, failed = 0 } = res.data || {};
      toast({
        title: 'Synced to Google Tasks',
        description: `${created} task(s) created${skipped ? `, ${skipped} already existed` : ''}${
          failed ? `, ${failed} could not be created` : ''
        }.`,
      });
    } catch (error) {
      toast({
        title: 'Sync failed',
        description: error?.response?.data?.error || 'Google Tasks could not be reached.',
        variant: 'destructive',
      });
    } finally {
      setSyncing(false);
    }
  };

  if (!data) return <div className="py-20 text-center text-[12px] text-muted-foreground">Tracing evidence coverage…</div>;

  return (
    <div>
      <PageHeader
        eyebrow="Traceability · requirements → evidence → policy → agent"
        title="Evidence coverage"
        description="Every regulatory requirement and questionnaire question with the evidence that supports it, the policy that governs it and the agents it applies to. Missing, outdated and unverified coverage is flagged, never smoothed over."
        actions={
          <button
            onClick={syncMissing}
            disabled={syncing || summary.missing === 0}
            className="inline-flex items-center gap-2 rounded-[3px] bg-primary px-3.5 py-2 text-[12.5px] font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            <ListTodo className="h-3.5 w-3.5" />
            {syncing ? 'Syncing…' : `Sync ${summary.missing} missing to Google Tasks`}
          </button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Coverage"
          value={summary.coverage}
          suffix="%"
          tone={summary.coverage >= 85 ? 'ok' : 'warn'}
          hint={`${summary.covered} of ${summary.total} fully evidenced and verified`}
        />
        <StatCard label="Missing" value={summary.missing} tone={summary.missing ? 'danger' : 'neutral'} hint="No evidence linked at all" />
        <StatCard label="Outdated" value={summary.outdated} tone={summary.outdated ? 'danger' : 'neutral'} hint="Evidence expired or past its valid-until date" />
        <StatCard label="Unverified" value={summary.unverified} tone={summary.unverified ? 'warn' : 'neutral'} hint="Evidence present but not signed off" />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex rounded-[3px] border border-border bg-card p-0.5">
          {[
            { key: 'regulatory', label: 'Regulatory requirements', icon: Scale, count: regulationRows.length },
            { key: 'questions', label: 'Questionnaire questions', icon: ClipboardList, count: questionRows.length },
          ].map(({ key, label, icon: Icon, count }) => (
            <button
              key={key}
              onClick={() => { setTab(key); setExpanded(null); setFilter('all'); }}
              className={`inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-1.5 text-[11.5px] ${
                tab === key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
              <span className={`font-mono text-[10px] ${tab === key ? 'text-white/60' : 'text-muted-foreground/70'}`}>{count}</span>
            </button>
          ))}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-[3px] px-2 py-1 text-[11px] ${
                filter === f.key ? 'bg-primary text-primary-foreground' : 'border border-border bg-card text-muted-foreground hover:text-foreground'
              }`}
            >
              {f.label} <span className="font-mono text-[10px] opacity-70">{countOf(f.key)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
          <h2 className="flex items-center gap-2 text-[13px] font-medium text-foreground">
            <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
            {tab === 'regulatory' ? 'Requirement coverage' : 'Question coverage'}
          </h2>
          <span className="text-[10.5px] text-muted-foreground">
            {visible.length} of {rows.length} shown · {data.evidence.length} evidence item(s) in the library
          </span>
        </div>

        {rows.length === 0 ? (
          <div className="px-4 py-14 text-center">
            <p className="text-[12.5px] text-foreground">
              {tab === 'regulatory' ? 'No regulatory requirements yet.' : 'No questionnaire questions yet.'}
            </p>
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              {tab === 'regulatory'
                ? 'Add crosswalk rows in the regulatory tracker and the coverage map builds itself.'
                : 'Import a questionnaire and its parsed questions to trace their evidence.'}
            </p>
          </div>
        ) : visible.length === 0 ? (
          <div className="px-4 py-14 text-center text-[12px] text-muted-foreground">
            Nothing in this state right now.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px]">
              <thead>
                <tr className="border-b border-border bg-muted text-left">
                  {(tab === 'regulatory'
                    ? ['Requirement', 'Evidence', 'Policies', 'Agents', 'Last reviewed', 'Coverage']
                    : ['Question', 'Questionnaire', 'Evidence', 'Policies', 'Agents', 'Coverage']
                  ).map((h) => (
                    <th key={h} className="px-3 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{h}</th>
                  ))}
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visible.map((row) => {
                  const open = expanded === row.id;
                  return [
                    <tr
                      key={row.id}
                      onClick={() => setExpanded(open ? null : row.id)}
                      className={`cursor-pointer align-top ${row.status === 'covered' ? '' : 'bg-[#FDF6F5]'}`}
                    >
                      <td className="max-w-[280px] px-3 py-2.5">
                        <p className="text-[12px] leading-snug text-foreground">{row.title}</p>
                        <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">{row.reference}</p>
                        {tab === 'regulatory' && row.context && (
                          <p className="mt-0.5 text-[10.5px] text-muted-foreground">{row.context}</p>
                        )}
                      </td>
                      {tab === 'questions' && (
                        <td className="max-w-[170px] px-3 py-2.5 text-[11px] leading-snug text-muted-foreground">{row.context}</td>
                      )}
                      <td className="px-3 py-2.5">
                        <span className={`text-[11.5px] ${row.evidence.length ? 'text-foreground' : 'text-[#B42318]'}`}>
                          {row.evidence.length || 'none'}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className={`text-[11.5px] ${row.policies.length ? 'text-foreground' : 'text-[#8A4B12]'}`}>
                          {row.policies.length || 'none'}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className={`text-[11.5px] ${row.agents.length ? 'text-foreground' : 'text-[#8A4B12]'}`}>
                          {row.agents.length || 'none'}
                        </span>
                      </td>
                      {tab === 'regulatory' && (
                        <td className="px-3 py-2.5 font-mono text-[10.5px] text-muted-foreground">{fmtDate(row.lastReviewed)}</td>
                      )}
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap items-center gap-1">
                          <StatusPill tone={COVERAGE_TONE[row.status]}>{COVERAGE_LABEL[row.status]}</StatusPill>
                          {row.status === 'covered' &&
                            row.issues.map((issue) => (
                              <StatusPill key={issue} tone={COVERAGE_TONE[issue]}>
                                {issue}
                              </StatusPill>
                            ))}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <ChevronDown className={`ml-auto h-3.5 w-3.5 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
                      </td>
                    </tr>,
                    open ? (
                      <tr key={`${row.id}-detail`}>
                        <td colSpan={7} className="p-0">
                          <CoverageDetail row={row} />
                        </td>
                      </tr>
                    ) : null,
                  ];
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-lg border border-border bg-card px-4 py-3">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8A4B12]" />
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Links are derived from each evidence item's requirement references, its policy, and bound agents. Evidence is current only
          when it is inside its validity window and has been verified; anything else is flagged here rather than counted as covered.
        </p>
      </div>
    </div>
  );
}