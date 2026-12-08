import { useCallback, useEffect, useMemo, useState } from 'react';
import { FileCheck2, FileDown, FileJson, RefreshCw, ShieldCheck, Upload } from 'lucide-react';
import EvidenceInventoryTable from '@/components/evidence/EvidenceInventoryTable';
import VendorEvidenceDialog from '@/components/evidence/VendorEvidenceDialog';
import TemplateList from '@/components/evidence/TemplateList';
import TemplateDialog from '@/components/evidence/TemplateDialog';
import GeneratePackageDialog from '@/components/evidence/GeneratePackageDialog';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import StatusPill from '@/components/StatusPill';
import { buildPackRows, summarizePack, REQUIREMENTS } from '@/lib/packs';
import { fmtDate, daysSince, downloadFile } from '@/lib/format';
import { exportPackPdf } from '@/lib/pdf';
import { scoreEvidenceItems } from '@/lib/evidenceScore';
import { listAll } from '@/lib/listAll';

const bump = (version) => `v${Number((version || 'v4').replace('v', '')) + 1}`;

export default function EvidencePacks() {
  const { toast } = useToast();
  const [packs, setPacks] = useState([]);
  const [agents, setAgents] = useState([]);
  const [bindings, setBindings] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [evidence, setEvidence] = useState([]);
  const [questionnaires, setQuestionnaires] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [generatingTemplate, setGeneratingTemplate] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [p, a, b, pol, e, q, v, tpl] = await Promise.all([
      listAll(base44.entities.EvidencePack),
      listAll(base44.entities.Agent),
      listAll(base44.entities.AgentPolicyBinding),
      listAll(base44.entities.Policy),
      listAll(base44.entities.EvidenceItem),
      listAll(base44.entities.Questionnaire),
      listAll(base44.entities.Vendor),
      listAll(base44.entities.EvidenceTemplate),
    ]);
    setTemplates(tpl);
    setPacks(p);
    setAgents(a);
    setBindings(b);
    setPolicies(pol);
    setEvidence(e);
    setQuestionnaires(q);
    setVendors(v);
    setSelectedId((prev) => prev || p[0]?.id || null);
    setLoading(false);
  }, []);

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, [load]);

  const selected = packs.find((p) => p.id === selectedId) || packs[0];
  const freshRows = useMemo(
    () => buildPackRows({ agents, bindings, policies, evidence }),
    [agents, bindings, policies, evidence]
  );
  const rows = selected?.rows?.length ? selected.rows : freshRows;
  const summary = summarizePack(freshRows);
  const frameworks = useMemo(() => Array.from(new Set(REQUIREMENTS.map((r) => r.framework))), []);
  const expired = evidence.filter((e) => e.status === 'expired');
  const scores = useMemo(() => scoreEvidenceItems({ evidence, policies }), [evidence, policies]);
  const inventory = evidence.slice(0, 14);

  const generate = async () => {
    setBusy(true);
    const built = buildPackRows({ agents, bindings, policies, evidence });
    const stats = summarizePack(built);
    const version = bump(selected?.version);
    await Promise.all(packs.filter((p) => p.status === 'current').map((p) => base44.entities.EvidencePack.update(p.id, { status: 'superseded' })));
    const created = await base44.entities.EvidencePack.create({
      title: 'Meridian Health AI — AI governance evidence pack',
      version,
      questionnaire_id: questionnaires.find((q) => q.status === 'in_progress')?.id || '',
      generated_by: 'Dana Whitfield',
      rows_count: stats.rows,
      gap_count: stats.gaps,
      coverage_percent: stats.coverage,
      status: 'current',
      rows: built,
      frameworks,
      notes: `Generated from ${agents.length} agents, ${policies.length} policies and ${evidence.length} evidence items.`,
    });
    base44.analytics.track({ eventName: 'evidence_pack_created' });
    await load();
    setSelectedId(created.id);
    setBusy(false);
    toast({ title: `Evidence pack ${version} generated`, description: `${stats.rows} traceability rows · ${stats.coverage}% coverage · ${stats.gaps} gap(s).` });
  };

  const submitVendorEvidence = async (payload) => {
    await base44.entities.EvidenceItem.create(payload);
    await load();
    toast({
      title: 'Evidence submitted',
      description: 'Checked against the active questionnaire. Incomplete items get a vendor reminder in 3 days; complete ones go to the agent owner for final verification.',
    });
  };

  const saveTemplate = async (payload) => {
    if (editingTemplate) {
      await base44.entities.EvidenceTemplate.update(editingTemplate.id, payload);
      toast({ title: 'Template updated', description: `${payload.items.length} documentation item(s) in ${payload.name}.` });
    } else {
      await base44.entities.EvidenceTemplate.create(payload);
      toast({ title: 'Template created', description: `${payload.items.length} documentation item(s) ready to reuse.` });
    }
    await load();
  };

  const deleteTemplate = async (template) => {
    await base44.entities.EvidenceTemplate.delete(template.id);
    await load();
    toast({ title: 'Template deleted', description: template.name });
  };

  const generateFromTemplate = async ({ template, vendor, agent }) => {
    const items = (template.items || []).map((item) => ({
      title: item.title,
      type: item.type || 'report',
      requirement_refs: item.requirement_refs || [],
      source_system: item.source_system || '',
      agent_id: agent?.id || '',
      agent_name: agent?.name || '',
      vendor_id: vendor.id,
      vendor_name: vendor.name,
      submitter_type: 'vendor',
      status: 'missing',
      review_status: 'pending_check',
      missing_requirements: item.requirement_refs || [],
      notes: `Requested with the ${template.name} template`,
    }));
    await base44.entities.EvidenceItem.bulkCreate(items);
    base44.analytics.track({ eventName: 'evidence_package_generated' });
    await load();
    toast({
      title: `${template.name} package created`,
      description: `${items.length} documentation item(s) requested from ${vendor.name}.`,
    });
  };

  const activeQuestionnaire = questionnaires.find((q) => q.status === 'in_progress') || questionnaires[0];

  if (loading) return <div className="py-20 text-center text-[12px] text-muted-foreground">Loading evidence packs…</div>;

  return (
    <div>
      <PageHeader
        eyebrow="Evidence engine · under 60 seconds"
        title="Evidence packs"
        description="Each row traces requirement → policy → agent → evidence → last-reviewed date. Gaps are shown, never smoothed over: the committee reads the gap column first."
        actions={
          <>
            <button
              onClick={() => setDialogOpen(true)}
              className="inline-flex items-center gap-2 rounded-[3px] border border-border bg-card px-3.5 py-2 text-[12.5px] font-medium text-foreground hover:bg-muted"
            >
              <Upload className="h-3.5 w-3.5" /> Add vendor evidence
            </button>
            <button
              onClick={() => downloadFile(JSON.stringify({ ...selected, rows }, null, 2), `evidence-pack-${selected?.version || 'v1'}.json`, 'application/json')}
              className="inline-flex items-center gap-2 rounded-[3px] border border-border bg-card px-3.5 py-2 text-[12.5px] font-medium text-foreground hover:bg-muted"
            >
              <FileJson className="h-3.5 w-3.5" /> Export JSON
            </button>
            <button
              onClick={() => selected && exportPackPdf({ ...selected, coverage_percent: summary.coverage, frameworks }, rows)}
              className="inline-flex items-center gap-2 rounded-[3px] border border-border bg-card px-3.5 py-2 text-[12.5px] font-medium text-foreground hover:bg-muted"
            >
              <FileDown className="h-3.5 w-3.5" /> Export PDF
            </button>
            <button onClick={generate} disabled={busy} className="inline-flex items-center gap-2 rounded-[3px] bg-primary px-3.5 py-2 text-[12.5px] font-medium text-primary-foreground disabled:opacity-50">
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} /> {busy ? 'Generating…' : 'Generate pack'}
            </button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Coverage" value={summary.coverage} suffix="%" tone={summary.coverage >= 85 ? 'ok' : 'warn'} hint={`${summary.rows - summary.gaps} of ${summary.rows} rows fully evidenced`} />
        <StatCard label="Gaps" value={summary.gaps} tone={summary.gaps ? 'danger' : 'ok'} hint="Rows missing evidence or a bound agent" />
        <StatCard label="Evidence items" value={evidence.length} hint={`${expired.length} expired · refresh before submit`} />
        <StatCard label="Current version" value={selected?.version || '—'} hint={`Generated ${selected ? fmtDate(selected.created_date) : '—'} · ${packs.length} versions retained`} />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {packs.map((p) => (
          <button
            key={p.id}
            onClick={() => setSelectedId(p.id)}
            className={`rounded-[3px] px-2.5 py-1.5 text-[11.5px] ${p.id === selected?.id ? 'bg-primary text-primary-foreground' : 'border border-border bg-card text-muted-foreground hover:text-foreground'}`}
          >
            {p.version}
            <span className={`ml-1.5 font-mono text-[10px] ${p.id === selected?.id ? 'text-white/60' : 'text-muted-foreground/70'}`}>{p.status}</span>
          </button>
        ))}
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {frameworks.map((f) => <StatusPill key={f} tone="info">{f}</StatusPill>)}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div>
            <h2 className="flex items-center gap-2 text-[13px] font-medium text-foreground">
              <FileCheck2 className="h-3.5 w-3.5 text-muted-foreground" /> {selected?.title || 'Evidence pack'} · {selected?.version}
            </h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {rows.length} rows · generated by {selected?.generated_by || '—'} · {selected?.status || 'draft'}
            </p>
          </div>
          <span className="text-[10.5px] text-muted-foreground">Regenerate after every register change</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px]">
            <thead>
              <tr className="border-b border-border bg-muted text-left">
                {['Requirement', 'Framework', 'Policy', 'Agents', 'Evidence', 'Last reviewed', 'Status'].map((h) => (
                  <th key={h} className="px-3 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row, i) => (
                <tr key={`${row.requirement_key}-${i}`} className={row.status !== 'current' ? 'bg-[#FDF6F5]' : ''}>
                  <td className="max-w-[230px] px-3 py-2.5">
                    <p className="text-[12px] leading-snug text-foreground">{row.requirement}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">{row.requirement_key}</p>
                  </td>
                  <td className="px-3 py-2.5 text-[11px] text-muted-foreground">{row.framework}</td>
                  <td className="max-w-[240px] px-3 py-2.5 text-[11.5px] leading-snug text-foreground">{row.policy}</td>
                  <td className="px-3 py-2.5 text-[11px] text-muted-foreground">{row.agents}</td>
                  <td className="max-w-[260px] px-3 py-2.5">
                    <span className={`text-[11px] leading-snug ${row.evidence === 'NO EVIDENCE' ? 'text-[#B42318]' : 'text-foreground'}`}>{row.evidence}</span>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[10.5px] text-muted-foreground">
                    {row.last_reviewed ? `${fmtDate(row.last_reviewed)} · ${daysSince(row.last_reviewed)}d` : '—'}
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusPill tone={row.status === 'current' ? 'ok' : row.status === 'expired' ? 'critical' : 'warning'}>{row.status}</StatusPill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <TemplateList
        templates={templates}
        onNew={() => {
          setEditingTemplate(null);
          setTemplateDialogOpen(true);
        }}
        onEdit={(template) => {
          setEditingTemplate(template);
          setTemplateDialogOpen(true);
        }}
        onGenerate={setGeneratingTemplate}
        onDelete={deleteTemplate}
      />

      <section className="mt-5 rounded-lg border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="flex items-center gap-2 text-[13px] font-medium text-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" /> Evidence inventory
          </h2>
          <span className="text-[11px] text-muted-foreground">Vanta/Drata export by file upload in MVP</span>
        </div>
        <EvidenceInventoryTable items={inventory} scores={scores} total={REQUIREMENTS.length} />
        <p className="border-t border-border px-4 py-2 text-[10.5px] text-muted-foreground">
          Showing {inventory.length} of {evidence.length} items. The coverage score counts how many of the {REQUIREMENTS.length} tracked
          requirements a file fulfils, through its requirement refs or the policy it evidences. Evidence never contains PHI; the pack
          cites artifacts, it does not reproduce records.
        </p>
      </section>

      <VendorEvidenceDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        vendors={vendors}
        agents={agents}
        questionnaire={activeQuestionnaire}
        onSubmit={submitVendorEvidence}
      />

      <TemplateDialog
        open={templateDialogOpen}
        onOpenChange={setTemplateDialogOpen}
        template={editingTemplate}
        onSubmit={saveTemplate}
      />

      <GeneratePackageDialog
        open={Boolean(generatingTemplate)}
        onOpenChange={(next) => {
          if (!next) setGeneratingTemplate(null);
        }}
        template={generatingTemplate}
        vendors={vendors}
        agents={agents}
        onSubmit={generateFromTemplate}
      />
    </div>
  );
}