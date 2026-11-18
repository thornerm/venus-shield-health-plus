import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Download, Building2, AlertTriangle } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import StatusPill from '@/components/StatusPill';
import AddVendorDialog from '@/components/vendors/AddVendorDialog';
import { downloadCsv, fmtDate, isoDate } from '@/lib/format';

const CATEGORY_LABEL = {
  llm_provider: 'LLM provider',
  subprocessor: 'Subprocessor',
  infrastructure: 'Infrastructure',
  analytics: 'Analytics',
  consulting: 'Consulting',
  other: 'Other',
};

const BAA_TONE = { signed: 'ok', in_review: 'warning', none: 'critical', not_required: 'neutral' };
const TIER_TONE = { low: 'ok', medium: 'warning', high: 'critical', critical: 'critical' };
const RISK_WEIGHT = { llm_provider: 25, subprocessor: 20, infrastructure: 10, analytics: 15, consulting: 5, other: 10 };

export default function Vendors() {
  const { toast } = useToast();
  const [vendors, setVendors] = useState([]);
  const [agents, setAgents] = useState([]);
  const [selected, setSelected] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [v, a] = await Promise.all([base44.entities.Vendor.list(), base44.entities.Agent.list()]);
    setVendors(v);
    setAgents(a);
    setLoading(false);
  }, []);

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, [load]);

  const stats = useMemo(() => {
    const signed = vendors.filter((v) => v.baa_status === 'signed').length;
    const missing = vendors.filter((v) => (v.baa_status === 'none' || v.baa_status === 'in_review') && (v.phi_access || v.category === 'llm_provider')).length;
    const high = vendors.filter((v) => v.risk_tier === 'high' || v.risk_tier === 'critical').length;
    return { signed, missing, high, total: vendors.length };
  }, [vendors]);

  const updateVendor = async (vendor, patch) => {
    setBusy(true);
    await base44.entities.Vendor.update(vendor.id, patch);
    await load();
    setSelected((prev) => (prev ? { ...prev, ...patch } : prev));
    setBusy(false);
  };

  const addVendor = async (form) => {
    setBusy(true);
    const score = form.risk_score || 0;
    const tier = score >= 75 ? 'critical' : score >= 55 ? 'high' : score >= 35 ? 'medium' : 'low';
    await base44.entities.Vendor.create({
      ...form,
      risk_tier: tier,
      last_reviewed_date: isoDate(),
      linked_agent_names: [],
    });
    await load();
    setBusy(false);
    setAddOpen(false);
    toast({ title: 'Vendor added', description: `${form.name} entered the subprocessor inventory.` });
  };

  const exportRegister = () => {
    downloadCsv(
      vendors.map((v) => ({
        vendor: v.name, category: v.category, baa_status: v.baa_status, baa_signed: v.baa_signed_date,
        phi_access: v.phi_access, risk_score: v.risk_score, risk_tier: v.risk_tier,
        linked_agents: (v.linked_agent_names || []).join('; '), owner: v.owner_name, last_reviewed: v.last_reviewed_date,
        notes: v.notes,
      })),
      'venus-shield-ai-risk-register.csv'
    );
  };

  if (loading) return <div className="py-20 text-center text-[12px] text-muted-foreground">Loading the vendor inventory…</div>;

  return (
    <div>
      <PageHeader
        eyebrow="Outbound review · 45 CFR 164.502(e), 164.504(e)"
        title="Vendors & BAAs"
        description="The client's own AI vendors and subprocessors, with BAA status and a proposed risk score. This inventory exports directly into the HIPAA risk analysis."
        actions={
          <>
            <button onClick={exportRegister} className="inline-flex items-center gap-2 rounded-[3px] border border-border bg-card px-3.5 py-2 text-[12.5px] font-medium text-foreground hover:bg-muted">
              <Download className="h-3.5 w-3.5" /> Export risk register
            </button>
            <button onClick={() => setAddOpen(true)} className="inline-flex items-center gap-2 rounded-[3px] bg-primary px-3.5 py-2 text-[12.5px] font-medium text-primary-foreground hover:opacity-90">
              <Plus className="h-3.5 w-3.5" /> Add vendor
            </button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Vendors tracked" value={stats.total} hint="LLM providers and PHI-capable subprocessors" />
        <StatCard label="BAA executed" value={stats.signed} tone="ok" hint="Covered by the single AWS BAA or their own" />
        <StatCard label="BAA gap" value={stats.missing} tone={stats.missing ? 'danger' : 'ok'} hint="PHI-exposed vendors without a signed BAA" />
        <StatCard label="High / critical risk" value={stats.high} tone={stats.high ? 'warn' : 'ok'} hint="Risk score ≥ 55 on the proposed rubric" />
      </div>

      {stats.missing > 0 && (
        <div className="mb-5 flex flex-col gap-2 rounded-lg border border-[#F2C7C2] bg-[#FDF3F2] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B42318]" />
            <p className="text-[12px] leading-relaxed text-[#912018]">
              {stats.missing} vendor(s) with PHI exposure have no signed BAA. No non-BAA LLM API may sit on a PHI path — the
              committee will ask for the executed agreement, not a roadmap.
            </p>
          </div>
          <button
            onClick={() => document.getElementById('vendor-table')?.scrollIntoView({ behavior: 'smooth' })}
            className="shrink-0 self-start rounded-[3px] bg-[#B42318] px-3 py-1.5 text-[12px] font-medium text-white sm:self-auto"
          >
            Review vendors
          </button>
        </div>
      )}

      <div id="vendor-table" className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="flex items-center gap-2 text-[13px] font-medium text-foreground">
            <Building2 className="h-3.5 w-3.5 text-muted-foreground" /> Subprocessor inventory
          </h2>
          <span className="text-[11px] text-muted-foreground">One BAA per vendor outside the single AWS BAA</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px]">
            <thead>
              <tr className="border-b border-border bg-muted text-left">
                {['Vendor', 'Category', 'BAA', 'Signed', 'PHI', 'Risk', 'Linked agents', 'Owner', ''].map((h) => (
                  <th key={h} className="px-4 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {vendors.map((v) => {
                const gap = (v.baa_status === 'none' || v.baa_status === 'in_review') && (v.phi_access || v.category === 'llm_provider');
                return (
                  <tr key={v.id} className={`transition-colors hover:bg-muted ${gap ? 'bg-[#FDF6F5]' : ''}`}>
                    <td className="px-4 py-3">
                      <p className="text-[12.5px] text-foreground">{v.name}</p>
                      <p className="mt-0.5 text-[10.5px] text-muted-foreground">{v.data_classes}</p>
                    </td>
                    <td className="px-4 py-3 text-[11.5px] text-muted-foreground">{CATEGORY_LABEL[v.category]}</td>
                    <td className="px-4 py-3">
                      <select
                        value={v.baa_status}
                        onChange={(e) => updateVendor(v, { baa_status: e.target.value })}
                        disabled={busy}
                        className="rounded-[3px] border border-border bg-white px-1.5 py-1 text-[11px] text-foreground outline-none"
                      >
                        <option value="signed">Signed</option>
                        <option value="in_review">In review</option>
                        <option value="none">None</option>
                        <option value="not_required">Not required</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-[11.5px] text-muted-foreground">{v.baa_signed_date ? fmtDate(v.baa_signed_date) : '—'}</td>
                    <td className="px-4 py-3">{v.phi_access ? <StatusPill tone="warning">PHI</StatusPill> : <span className="text-[11.5px] text-muted-foreground">No</span>}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11.5px] text-foreground">{v.risk_score}</span>
                        <div className="h-1 w-12 overflow-hidden rounded-full bg-secondary">
                          <div className={`h-full ${v.risk_score >= 55 ? 'bg-[#B42318]' : v.risk_score >= 35 ? 'bg-[#B54708]' : 'bg-[#067647]'}`} style={{ width: `${v.risk_score}%` }} />
                        </div>
                        <StatusPill tone={TIER_TONE[v.risk_tier]}>{v.risk_tier}</StatusPill>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[11.5px] text-muted-foreground">
                      {(v.linked_agent_names || []).length ? (v.linked_agent_names || []).slice(0, 2).join(', ') : '—'}
                      {(v.linked_agent_names || []).length > 2 && <span className="text-muted-foreground/70"> +{v.linked_agent_names.length - 2}</span>}
                    </td>
                    <td className="px-4 py-3 text-[11.5px] text-muted-foreground">{v.owner_name || <span className="text-[#B42318]">unowned</span>}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setSelected(selected?.id === v.id ? null : v)} className="text-[11px] text-muted-foreground hover:text-foreground">
                        {selected?.id === v.id ? 'Hide' : 'Notes'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {selected && (
          <div className="border-t border-border bg-muted px-4 py-3">
            <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">{selected.name} · review note</p>
            <p className="mt-1 text-[12px] leading-relaxed text-foreground">{selected.notes || 'No note recorded.'}</p>
            <p className="mt-1 text-[10.5px] text-muted-foreground">
              Last reviewed {fmtDate(selected.last_reviewed_date)} · BAA {selected.baa_status.replace('_', ' ')} · risk {selected.risk_score} ({selected.risk_tier})
            </p>
          </div>
        )}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-card p-4">
          <h3 className="text-[12.5px] font-medium text-foreground">Proposed risk rubric</h3>
          <p className="mt-0.5 text-[11px] text-muted-foreground">PROPOSED — not specified in the PRD. Score 0–100, reviewed at each attestation cycle.</p>
          <ul className="mt-2.5 space-y-1.5 text-[11.5px] text-muted-foreground">
            <li className="flex justify-between border-b border-dashed border-border pb-1"><span>Category weight</span><span className="font-mono text-foreground">{Object.entries(RISK_WEIGHT).map(([k, v]) => `${CATEGORY_LABEL[k]} ${v}`).join(' · ')}</span></li>
            <li className="flex justify-between border-b border-dashed border-border pb-1"><span>PHI exposure</span><span className="font-mono text-foreground">+25</span></li>
            <li className="flex justify-between border-b border-dashed border-border pb-1"><span>BAA missing / in review</span><span className="font-mono text-foreground">+20 / +10</span></li>
            <li className="flex justify-between border-b border-dashed border-border pb-1"><span>No named owner</span><span className="font-mono text-foreground">+10</span></li>
            <li className="flex justify-between"><span>Review overdue &gt; 12 months</span><span className="font-mono text-foreground">+10</span></li>
          </ul>
          <p className="mt-2 text-[10.5px] text-muted-foreground">Tiers: low &lt; 35 · medium 35–54 · high 55–74 · critical ≥ 75.</p>
        </section>

        <section className="rounded-lg border border-border bg-card p-4">
          <h3 className="text-[12.5px] font-medium text-foreground">Reference posture</h3>
          <ul className="mt-2 space-y-2 text-[11.5px] leading-relaxed text-muted-foreground">
            <li>Venus applies the same posture to itself: every subprocessor BAA-covered, no non-BAA LLM APIs.</li>
            <li>Baby-step onboarding: a vendor added outside the single AWS BAA needs its own executed BAA review before any PHI-adjacent use.</li>
            <li>Typical client posture is OpenAI or Azure OpenAI under a BAA. Where OpenAI is not yet covered, traffic routes through Azure OpenAI.</li>
            <li>The register links vendors to agents by name; an agent whose vendor has no BAA raises R-10.</li>
          </ul>
        </section>
      </div>

      <AddVendorDialog open={addOpen} onOpenChange={setAddOpen} onCreate={addVendor} busy={busy} />
    </div>
  );
}