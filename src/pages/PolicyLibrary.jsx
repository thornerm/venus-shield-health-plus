import { useCallback, useEffect, useMemo, useState } from 'react';
import { FileDown, FileText, ShieldCheck, Upload } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import StatusPill from '@/components/StatusPill';
import PolicyDialog from '@/components/policies/PolicyDialog';
import AddOnCard from '@/components/policies/AddOnCard';
import RuntimePolicies from '@/components/policies/RuntimePolicies';
import PolicyImportDialog from '@/components/policies/PolicyImportDialog';
import { POLICY_STATUS_LABEL } from '@/lib/constants';
import { fmtDate, isoDate, downloadDoc, downloadCsv } from '@/lib/format';
import { listAll } from '@/lib/listAll';

const bump = (version) => {
  const match = /v(\d+)\.(\d+)/.exec(version || 'v0.1');
  if (!match) return 'v0.2';
  return `v${match[1]}.${Number(match[2]) + 1}`;
};

export default function PolicyLibrary() {
  const { toast } = useToast();
  const [policies, setPolicies] = useState([]);
  const [versions, setVersions] = useState([]);
  const [bindings, setBindings] = useState([]);
  const [agents, setAgents] = useState([]);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [importOpen, setImportOpen] = useState(false);

  const load = useCallback(async () => {
    const [p, v, b, a] = await Promise.all([
      listAll(base44.entities.Policy),
      listAll(base44.entities.PolicyVersion),
      listAll(base44.entities.AgentPolicyBinding),
      listAll(base44.entities.Agent),
    ]);
    setPolicies(p.sort((x, y) => x.code.localeCompare(y.code)));
    setVersions(v);
    setBindings(b);
    setAgents(a);
    setLoading(false);
  }, []);

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, [load]);

  const templates = policies.filter((p) => !p.is_addon);
  const addons = policies.filter((p) => p.is_addon);

  const stats = useMemo(() => {
    const approved = templates.filter((p) => p.status === 'approved' || p.status === 'delivered').length;
    const phiAgents = agents.filter((a) => a.phi_capable && a.status !== 'retired');
    const oversight = phiAgents.filter((a) => bindings.some((b) => b.agent_id === a.id && b.policy_code === 'P-3' && b.status === 'bound')).length;
    return { approved, phi: phiAgents.length, oversight, coverage: phiAgents.length ? Math.round((oversight / phiAgents.length) * 100) : 0 };
  }, [templates, agents, bindings]);

  const saveVersion = async (policy, body, owner) => {
    setBusy(true);
    const version = bump(policy.current_version);
    await base44.entities.PolicyVersion.create({
      policy_id: policy.id,
      policy_title: policy.title,
      version,
      body,
      change_summary: `Consultant edit — ${body.split(/\s+/).length} words. Returned to review for owner approval.`,
      edited_by: 'Venus consultant',
      immutable: true,
      retention_until: '2032-10-27',
    });
    await base44.entities.Policy.update(policy.id, {
      body,
      current_version: version,
      owner_name: owner || policy.owner_name,
      status: 'in_review',
      last_reviewed_date: isoDate(),
    });
    await load();
    setSelected({ ...policy, body, current_version: version, owner_name: owner || policy.owner_name, status: 'in_review' });
    setBusy(false);
    toast({ title: 'Version saved', description: `${policy.code} ${version} is in review for owner approval.` });
  };

  const approve = async (policy, owner) => {
    setBusy(true);
    const today = isoDate();
    await base44.entities.Policy.update(policy.id, {
      status: 'approved',
      owner_name: owner || policy.owner_name,
      approval_date: today,
      last_reviewed_date: today,
    });
    await base44.entities.PolicyVersion.create({
      policy_id: policy.id,
      policy_title: policy.title,
      version: policy.current_version,
      body: policy.body,
      change_summary: 'Owner approval recorded. Version sealed as immutable.',
      edited_by: 'Venus consultant',
      approved_by: owner || policy.owner_name,
      approved_date: today,
      immutable: true,
      retention_until: '2032-10-27',
    });
    await load();
    setSelected({ ...policy, status: 'approved', approval_date: today, owner_name: owner || policy.owner_name });
    setBusy(false);
    toast({ title: 'Approval recorded', description: `${policy.code} approved by ${owner || policy.owner_name}.` });
  };

  const deliver = async (policy) => {
    setBusy(true);
    await base44.entities.Policy.update(policy.id, { status: 'delivered', delivered_at: isoDate() });
    await load();
    setSelected({ ...policy, status: 'delivered', delivered_at: isoDate() });
    setBusy(false);
    toast({ title: 'Delivered', description: `${policy.code} marked delivered — DOCX and PDF are available.` });
  };

  const exportPackIndex = () => {
    downloadCsv(
      policies.map((p) => ({
        code: p.code, title: p.title, jurisdiction: p.jurisdiction, version: p.current_version,
        status: p.status, owner: p.owner_name, approved: p.approval_date, delivered: p.delivered_at,
        agents_bound: bindings.filter((b) => b.policy_id === p.id && b.status === 'bound').length,
      })),
      'venus-shield-policy-pack.csv'
    );
  };

  if (loading) return <div className="py-20 text-center text-[12px] text-muted-foreground">Loading the policy pack…</div>;

  return (
    <div>
      <PageHeader
        eyebrow="Policy Builder · six MVP templates"
        title="Policy library"
        description="Generated from the healthcare templates, edited by a Venus consultant, version-stamped and approved by a named owner. Add-ons are date-stamped and gated by jurisdiction and product certification."
        actions={
          <>
            <button onClick={exportPackIndex} className="inline-flex items-center gap-2 rounded-[3px] border border-border bg-card px-3.5 py-2 text-[12.5px] font-medium text-foreground hover:bg-muted">
              <FileDown className="h-3.5 w-3.5" /> Export pack index
            </button>
            <button onClick={() => setImportOpen(true)} className="inline-flex items-center gap-2 rounded-[3px] border border-border bg-card px-3.5 py-2 text-[12.5px] font-medium text-foreground hover:bg-muted">
              <Upload className="h-3.5 w-3.5" /> Import CSV
            </button>
            <button onClick={() => setSelected(templates[0])} className="inline-flex items-center gap-2 rounded-[3px] bg-primary px-3.5 py-2 text-[12.5px] font-medium text-primary-foreground hover:opacity-90">
              <FileText className="h-3.5 w-3.5" /> Open latest policy
            </button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Templates approved" value={stats.approved} suffix="/ 6" tone="ok" hint="Delivered within 10 business days of kickoff" />
        <StatCard label="Oversight coverage" value={stats.coverage} suffix="%" tone={stats.coverage < 100 ? 'danger' : 'ok'} hint={`${stats.oversight} of ${stats.phi} PHI-capable agents bound to P-3`} />
        <StatCard label="Versions sealed" value={versions.filter((v) => v.immutable).length} hint="Immutable, retained six years" />
        <StatCard label="Jurisdiction add-ons" value={addons.length} hint="CA, CO, TX and ONC-gated" />
      </div>

      <RuntimePolicies />

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-[13px] font-medium text-foreground">MVP policy templates</h2>
          <span className="text-[11px] text-muted-foreground">PRD §7 · owner approval required before delivery</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px]">
            <thead>
              <tr className="border-b border-border bg-muted text-left">
                {['Policy', 'Status', 'Version', 'Owner', 'Approved', 'Agents bound', ''].map((h) => (
                  <th key={h} className="px-4 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {templates.map((p) => {
                const bound = bindings.filter((b) => b.policy_id === p.id && b.status === 'bound').length;
                const gaps = bindings.filter((b) => b.policy_id === p.id && b.status === 'gap').length;
                return (
                  <tr key={p.id} onClick={() => setSelected(p)} className="cursor-pointer transition-colors hover:bg-muted">
                    <td className="px-4 py-3">
                      <p className="text-[12.5px] text-foreground"><span className="mr-1.5 font-mono text-[10.5px] text-muted-foreground">{p.code}</span>{p.title}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{p.summary}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill tone={p.status === 'approved' || p.status === 'delivered' ? 'ok' : p.status === 'in_review' ? 'warning' : 'neutral'}>
                        {POLICY_STATUS_LABEL[p.status]}
                      </StatusPill>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11.5px] text-muted-foreground">{p.current_version}</td>
                    <td className="px-4 py-3 text-[12px] text-foreground">{p.owner_name || '—'}</td>
                    <td className="px-4 py-3 text-[12px] text-muted-foreground">{p.approval_date ? fmtDate(p.approval_date) : '—'}</td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-[11.5px] text-foreground">{bound}</span>
                      {gaps > 0 && <span className="ml-1 font-mono text-[11px] text-[hsl(var(--theme-destructive-text-1))]">· {gaps} gap</span>}
                    </td>
                    <td className="px-4 py-3 text-right text-[11.5px] text-muted-foreground">Open →</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-6">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-[13px] font-medium text-foreground">Jurisdiction &amp; product add-ons</h2>
            <p className="mt-0.5 text-[11.5px] text-muted-foreground">Date-stamped and kept current through the retainer. Applicability is a rule, not an assumption.</p>
          </div>
          <span className="text-[11px] text-muted-foreground">Colorado: SB 24-205 repealed → SB 26-189 effective 2027-01-01</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {addons.map((p) => (
            <AddOnCard key={p.id} policy={p} onOpen={setSelected} />
          ))}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-card p-4">
          <h3 className="flex items-center gap-2 text-[12.5px] font-medium text-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" /> How policies bind to register entries
          </h3>
          <ul className="mt-2.5 space-y-2 text-[11.5px] leading-relaxed text-muted-foreground">
            <li><span className="font-mono text-[10.5px] text-foreground">P-3 → every PHI-capable agent</span> — required, PRD §16. Unbound PHI agents render red.</li>
            <li><span className="font-mono text-[10.5px] text-foreground">P-1 → every agent</span> — PROPOSED: acceptable use covers all discovered agents.</li>
            <li><span className="font-mono text-[10.5px] text-foreground">P-6 → PHI-capable agents</span> — PROPOSED: prompt-level PHI controls follow PHI exposure.</li>
            <li><span className="font-mono text-[10.5px] text-foreground">P-2 → agents on an external AI vendor</span> — PROPOSED: vendor management tracks the subprocessor chain.</li>
            <li><span className="font-mono text-[10.5px] text-foreground">P-4 → PHI-handling agents</span> — PROPOSED: incident path attached to PHI exposure.</li>
            <li><span className="font-mono text-[10.5px] text-foreground">P-5 → hosted-model agents</span> — PROPOSED: upstream model change risk.</li>
          </ul>
        </section>
        <section className="rounded-lg border border-border bg-card p-4">
          <h3 className="text-[12.5px] font-medium text-foreground">Delivery rules</h3>
          <dl className="mt-2.5 space-y-2 text-[11.5px]">
            {[
              ['Generation', 'Policy Builder output, edited by a Venus consultant — never delivered unedited.'],
              ['Version stamp', 'Every save creates an immutable PolicyVersion; approval seals the version.'],
              ['Named owner', 'Approval requires an owner. Owner is recorded on the policy and the version.'],
              ['Timing', 'DOCX and PDF within 10 business days of kickoff (PRD §8, A2).'],
              ['Retention', 'Six years, S3 Object Lock compliance mode — applied at bucket creation.'],
              ['Add-ons', 'Gated by jurisdiction and certification. ONC HTI-1 never applied to a non-certified product.'],
            ].map(([k, v]) => (
              <div key={k} className="flex gap-3">
                <dt className="w-[92px] shrink-0 text-muted-foreground">{k}</dt>
                <dd className="text-foreground">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button
              onClick={() => downloadDoc('Policy delivery checklist', '<p>Generated by the Venus Shield Healthcare Compliance Module.</p>')}
              className="inline-flex items-center gap-1.5 rounded-[3px] border border-border px-2.5 py-1.5 text-[11.5px] text-foreground hover:bg-muted"
            >
              <FileDown className="h-3 w-3" /> Delivery checklist
            </button>
          </div>
        </section>
      </div>

      <PolicyDialog
        policy={selected}
        versions={versions}
        bindings={bindings}
        open={!!selected}
        busy={busy}
        onOpenChange={(v) => !v && setSelected(null)}
        onSaveVersion={saveVersion}
        onApprove={approve}
        onDeliver={deliver}
      />

      <PolicyImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        existingPolicies={policies}
        onImported={load}
      />
    </div>
  );
}