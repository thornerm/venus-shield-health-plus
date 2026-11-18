import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Switch } from '@/components/ui/switch';
import VerdictBadge from '@/components/governance/VerdictBadge';
import RuntimePolicyDialog from '@/components/policies/RuntimePolicyDialog';
import { POLICY_CATEGORIES, policyCategory } from '@/lib/shieldPolicies';
import { fmtDate } from '@/lib/format';

const page = (r) => (Array.isArray(r) ? r : r.items || []);

export default function RuntimePolicies() {
  const isAdmin = useAuth().user?.role === 'admin';
  const [policies, setPolicies] = useState(null);
  const [decisions, setDecisions] = useState({});
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    const [p, agg] = await Promise.all([
      base44.entities.ShieldPolicy.filter({}, { sort: '-priority', limit: 200 }),
      base44.entities.ActionRecord.aggregate({ groupBy: 'policy_matched_name' }),
    ]);
    const by = {};
    (agg?.rows || []).forEach((row) => { if (row.policy_matched_name) by[row.policy_matched_name] = row.count; });
    setDecisions(by);
    setPolicies(page(p));
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggle = async (p) => {
    await base44.entities.ShieldPolicy.update(p.id, { is_active: !p.is_active });
    load();
  };
  const openForm = (p) => { setEditing(p); setOpen(true); };
  const active = (policies || []).filter((p) => p.is_active).length;

  return (
    <div className="mb-6 overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div>
          <h2 className="text-[13px] font-medium text-foreground">Runtime governance policies</h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {policies ? `${policies.length} configured · ${active} active. ` : ''}Enforced on every agent action. A block always outweighs an approval requirement.
          </p>
        </div>
        {isAdmin && (
          <button onClick={() => openForm(null)} className="inline-flex items-center gap-2 rounded-[3px] bg-primary px-3.5 py-2 text-[12.5px] font-medium text-primary-foreground hover:opacity-90">
            <Plus className="h-3.5 w-3.5" /> New policy
          </button>
        )}
      </div>
      {!policies ? (
        <p className="px-4 py-10 text-center text-[12px] text-muted-foreground">Loading runtime policies…</p>
      ) : policies.length === 0 ? (
        <p className="px-4 py-10 text-center text-[12px] text-muted-foreground">No runtime policies yet. Agent actions are governed by passport rules only.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px]">
            <thead>
              <tr className="border-b border-border bg-muted text-left">
                {['Policy', 'Category', 'Enforcement', 'Priority', 'Decisions', 'Last modified', 'Active', ''].map((h) => (
                  <th key={h} className="px-4 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {policies.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <p className="text-[12.5px] text-foreground">{p.name}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{p.description}</p>
                  </td>
                  <td className="px-4 py-3 text-[12px] text-foreground">{POLICY_CATEGORIES[policyCategory(p)]}</td>
                  <td className="px-4 py-3"><VerdictBadge value={p.required_decision} /></td>
                  <td className="px-4 py-3 font-mono text-[11.5px] text-foreground">{p.priority}</td>
                  <td className="px-4 py-3 font-mono text-[11.5px] text-muted-foreground">{decisions[p.name] ?? 0}</td>
                  <td className="px-4 py-3 text-[12px] text-muted-foreground">{fmtDate(p.updated_date || p.created_date)}</td>
                  <td className="px-4 py-3">
                    <Switch checked={!!p.is_active} disabled={!isAdmin} onCheckedChange={() => toggle(p)} aria-label={`Toggle ${p.name}`} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {isAdmin && (
                      <button onClick={() => openForm(p)} aria-label={`Edit ${p.name}`} className="rounded-[3px] p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <RuntimePolicyDialog open={open} onOpenChange={setOpen} editing={editing} onSaved={() => { setOpen(false); load(); }} />
    </div>
  );
}