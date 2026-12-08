import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Scale, RefreshCw, Plug } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import PageHeader from '@/components/PageHeader';
import StatusPill from '@/components/StatusPill';
import { fmtDate, isoDate } from '@/lib/format';

const FEASIBILITY = [
  {
    api: 'AWS Bedrock Agents', field: 'Agent identity, model, instruction, action groups, knowledge bases',
    status: 'Available', note: 'ListAgents / GetAgent expose the per-agent record Shield maps into the register.',
    source: 'https://docs.aws.amazon.com/bedrock/latest/APIReference/API_agent_ListAgents.html',
  },
  {
    api: 'AWS Bedrock Agents', field: 'Owner, PHI-capable flag, policy mapping',
    status: 'Not available', note: 'Shield-derived fields. Upstream never exposes them; they are asserted in the register.',
    source: 'https://docs.aws.amazon.com/bedrock/latest/APIReference/API_agent_ListAgents.html',
  },
  {
    api: 'OpenAI org admin', field: 'Projects, users, audit logs',
    status: 'Available', note: 'Administration API covers org structure and audit events. Discovery is real, not assumed.',
    source: 'https://platform.openai.com/docs/api-reference/administration',
  },
  {
    api: 'OpenAI org admin', field: 'Agent listing and per-agent metadata',
    status: 'Not available', note: 'No agents resource. Assistants are not a register; agents must be entered manually with a self-attested badge.',
    source: 'https://platform.openai.com/docs/api-reference/administration',
  },
  {
    api: 'Azure OpenAI', field: 'Model deployments and model versions',
    status: 'Available', note: 'Deployment and model read scopes are exposed; useful for model-change tracking.',
    source: 'https://learn.microsoft.com/en-us/azure/ai-foundry/openai/reference',
  },
  {
    api: 'Azure OpenAI', field: 'Agent definitions, tools and data sources',
    status: 'Partial', note: 'Deployments only. Orchestration above the deployment is not visible to this API.',
    source: 'https://learn.microsoft.com/en-us/azure/ai-foundry/openai/reference',
  },
  {
    api: 'Copilot Studio (Power Platform admin)', field: 'Agent enumeration',
    status: 'Unverified', note: 'Enumeration is expected through Power Platform admin APIs; field-level coverage is unverified pending a live tenant test.',
    source: 'https://learn.microsoft.com/en-us/power-platform/admin/',
  },
  {
    api: 'Copilot Studio (Power Platform admin)', field: 'Tools, data sources, model per agent',
    status: 'Unverified', note: 'Not confirmed from vendor documentation. Ship the connector behind contract tests, not assumptions.',
    source: 'https://learn.microsoft.com/en-us/power-platform/admin/',
  },
  {
    api: 'Manual CSV', field: 'All register fields',
    status: 'Available', note: 'Load-bearing path: every field is accepted, every entry carries a self-attested badge and reconciles at attestation.',
    source: 'https://www.ecfr.gov/current/title-45/subtitle-A/subchapter-C/part-164/subpart-C/section-164.308',
  },
];

const STATUS_TONE = { Available: 'ok', Partial: 'warning', 'Not available': 'critical', Unverified: 'neutral' };

const TRACKER_URL = 'https://docs.google.com/spreadsheets/d/10nzcpdClaeyrgijJDDfjY-zQQMM0VY_a-rCgzrT3I9w/edit?usp=sharing';

const PAGE = 25;

const ASSUMPTIONS = [
  'The linked Google Sheet control catalog governs regulatory status; the earlier PRD tracker is no longer the baseline. Rows marked as changed carry the catalog statement that Colorado SB 24-205 was repealed on 14 May 2026 and replaced by SB 26-189, effective 1 January 2027.',
  'Primary-source verification is recorded per row with a check date. Recording a check is an operator assertion; outside healthcare counsel confirms deliverable wording.',
  'The HHS Security Rule update is treated as a proposal, so no compliance claim is made against it. The register is shaped as a prospective asset inventory only.',
  'ONC HTI-1 applies only to ONC-certified health IT. Meridian is not certified, so the template is shipped as reference and excluded from the pack.',
  'Hospital questionnaires are private contractual instruments. No legal status is claimed and the library is evidence, not authority.',
  'Shield stores agent metadata only. A BAA is signed because connectors may surface log snippets, not because the Module stores PHI.',
  'No runtime enforcement, no inline gateway, no MCP proxy. Shield is never in the client production request path.',
  'All processing is US-only; LLM features route through Bedrock-hosted Claude under the single AWS BAA, with human review enforced in the Module.',
];

export default function Regulatory() {
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [counts, setCounts] = useState({ changed: 0, proposed: 0, checked: 0 });
  const [expanded, setExpanded] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [page, changed, proposed, checked] = await Promise.all([
      base44.entities.RegulatoryItem.filter({}, { sort: 'regulation', limit: PAGE }),
      base44.entities.RegulatoryItem.count({ baseline_changed: true }),
      base44.entities.RegulatoryItem.count({ current_status: { $regex: 'proposed', $options: 'i' } }),
      base44.entities.RegulatoryItem.count({ date_checked: { $ne: null } }),
    ]);
    setItems(page.items || []);
    setCursor(page.next_cursor || null);
    setHasMore(Boolean(page.has_more));
    setCounts({ changed, proposed, checked });
    setLoading(false);
  }, []);

  const loadMore = async () => {
    setLoadingMore(true);
    const page = await base44.entities.RegulatoryItem.filter({}, { sort: 'regulation', limit: PAGE, cursor });
    setItems((prev) => [...prev, ...(page.items || [])]);
    setCursor(page.next_cursor || null);
    setHasMore(Boolean(page.has_more));
    setLoadingMore(false);
  };

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, [load]);

  const recordCheck = async (item) => {
    setBusy(true);
    await base44.entities.RegulatoryItem.update(item.id, { date_checked: isoDate() });
    await load();
    setBusy(false);
    toast({ title: 'Check recorded', description: `${item.regulation} · ${isoDate()}. Counsel sign-off still required for deliverable wording.` });
  };

  if (loading) return <div className="py-20 text-center text-[12px] text-muted-foreground">Loading the crosswalk…</div>;

  return (
    <div>
      <PageHeader
        eyebrow="Crosswalk verification · checked 2026-10-27"
        title="Regulatory tracker"
        description="Every crosswalk row with its current status, effective date, primary source and the artifact it drives, linked to the Google Sheet control catalog. A repealed or proposed rule never becomes a compliance claim."
        actions={
          <a
            href={TRACKER_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-[3px] border border-border bg-card px-3.5 py-2 text-[12.5px] font-medium text-foreground hover:bg-muted"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Open tracker sheet
          </a>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        <StatusPill tone="warning">{counts.changed} baseline change(s)</StatusPill>
        <StatusPill tone="info">{counts.proposed} proposal(s) — no claim</StatusPill>
        <StatusPill tone="neutral">{counts.checked} rows with a recorded check</StatusPill>
        <StatusPill tone="accent">outside counsel review required before delivery</StatusPill>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="flex items-center gap-2 text-[13px] font-medium text-foreground">
            <Scale className="h-3.5 w-3.5 text-muted-foreground" /> Requirement crosswalk
          </h2>
          <a href={TRACKER_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline">
            Source: Google Sheet tracker <ExternalLink className="h-2.5 w-2.5" />
          </a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px]">
            <thead>
              <tr className="border-b border-border bg-muted text-left">
                {['Requirement', 'Tracker statement', 'Current status', 'Effective', 'Source', 'Checked', 'Artifact', ''].map((h) => (
                  <th key={h} className="px-3 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((r) => (
                <tr key={r.id} className={`align-top ${r.baseline_changed ? 'bg-[#FDF8F1]' : ''}`}>
                  <td className="max-w-[210px] px-3 py-2.5">
                    <p className="text-[12px] leading-snug text-foreground">{r.regulation}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">{r.citation}</p>
                  </td>
                  <td className="max-w-[230px] px-3 py-2.5 text-[11px] leading-snug text-muted-foreground">{r.prd_statement}</td>
                  <td className="max-w-[250px] px-3 py-2.5">
                    <div className="flex items-start gap-1.5">
                      {r.baseline_changed && <StatusPill tone="warning">changed</StatusPill>}
                      <p className="text-[11px] leading-snug text-foreground">{r.current_status}</p>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[10.5px] text-muted-foreground">{r.effective_date}</td>
                  <td className="px-3 py-2.5">
                    <a href={r.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10.5px] text-primary hover:underline">
                      primary source <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[10.5px] text-muted-foreground">{fmtDate(r.date_checked)}</td>
                  <td className="max-w-[190px] px-3 py-2.5 text-[11px] leading-snug text-muted-foreground">{r.module_artifact}</td>
                  <td className="px-3 py-2.5 text-right">
                    <button onClick={() => setExpanded(expanded === r.id ? null : r.id)} className="text-[10.5px] text-muted-foreground hover:text-foreground">
                      {expanded === r.id ? 'Hide' : 'Detail'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {hasMore && (
          <div className="border-t border-border px-4 py-2">
            <button onClick={loadMore} disabled={loadingMore} className="text-[11px] text-primary hover:underline disabled:opacity-50">
              {loadingMore ? 'Loading…' : 'Load more rows'}
            </button>
          </div>
        )}
        {expanded && (
          <div className="border-t border-border bg-muted px-4 py-3">
            {(() => {
              const r = items.find((i) => i.id === expanded);
              return (
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-[12px] font-medium text-foreground">{r.regulation}</p>
                      <p className="mt-0.5 font-mono text-[10.5px] text-muted-foreground">{r.citation} · {r.jurisdiction}</p>
                    </div>
                    <button
                      onClick={() => recordCheck(r)}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 rounded-[3px] border border-border bg-white px-2.5 py-1 text-[11px] text-foreground hover:bg-muted disabled:opacity-50"
                    >
                      <RefreshCw className="h-3 w-3" /> Record check today
                    </button>
                  </div>
                  <p className="mt-2 text-[11.5px] leading-relaxed text-foreground">{r.impact}</p>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">Note: {r.notes}</p>
                  <a href={r.source_url} target="_blank" rel="noreferrer" className="mt-1.5 inline-block break-all font-mono text-[10px] text-primary hover:underline">
                    {r.source_url}
                  </a>
                </div>
              );
            })()}
          </div>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-[1.35fr_1fr]">
        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="border-b border-border px-4 py-3">
            <h2 className="flex items-center gap-2 text-[13px] font-medium text-foreground">
              <Plug className="h-3.5 w-3.5 text-muted-foreground" /> Connector feasibility
            </h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Whether each named API exposes the per-agent fields the register expects. Reviewed 2026-10-27 against vendor documentation.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead>
                <tr className="border-b border-border bg-muted text-left">
                  {['API', 'Field', 'Verdict', 'Why'].map((h) => (
                    <th key={h} className="px-3 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {FEASIBILITY.map((f, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2 align-top">
                      <p className="text-[11.5px] text-foreground">{f.api}</p>
                      <a href={f.source} target="_blank" rel="noreferrer" className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-primary hover:underline">
                        docs <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    </td>
                    <td className="max-w-[190px] px-3 py-2 align-top text-[11px] leading-snug text-muted-foreground">{f.field}</td>
                    <td className="px-3 py-2 align-top"><StatusPill tone={STATUS_TONE[f.status]}>{f.status}</StatusPill></td>
                    <td className="max-w-[260px] px-3 py-2 align-top text-[11px] leading-snug text-muted-foreground">{f.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-border px-4 py-2 text-[10.5px] text-muted-foreground">
            Only Bedrock Agents exposes full per-agent metadata. Manual CSV entry with a self-attested badge is load-bearing, not a
            fallback.
          </p>
        </section>

        <section className="rounded-lg border border-border bg-card p-4">
          <h2 className="text-[13px] font-medium text-foreground">Assumptions log</h2>
          <ol className="mt-2.5 space-y-2">
            {ASSUMPTIONS.map((a, i) => (
              <li key={i} className="flex gap-2 text-[11px] leading-relaxed text-muted-foreground">
                <span className="font-mono text-[10px] text-muted-foreground/70">A{i + 1}</span>
                <span>{a}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}