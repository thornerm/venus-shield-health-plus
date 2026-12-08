import { useCallback, useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import AssignedQuestionnaire from '@/components/vendor-portal/AssignedQuestionnaire';
import EvidenceCard from '@/components/vendor-portal/EvidenceCard';
import UploadEvidenceDialog from '@/components/vendor-portal/UploadEvidenceDialog';
import EngagementTracker from '@/components/vendor-portal/EngagementTracker';
import { listAll } from '@/lib/listAll';

export default function VendorPortal() {
  const [user, setUser] = useState(null);
  const [vendors, setVendors] = useState([]);
  const [questionnaire, setQuestionnaire] = useState(null);
  const [vendorId, setVendorId] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    (async () => {
      const [me, vs, qs] = await Promise.all([
        base44.auth.me(),
        listAll(base44.entities.Vendor),
        listAll(base44.entities.Questionnaire),
      ]);
      const own = vs.find((v) => v.contact_email && v.contact_email.toLowerCase() === me.email.toLowerCase());
      setUser(me);
      setVendors(vs);
      setVendorId(own?.id || '');
      setQuestionnaire(qs.find((q) => q.status === 'in_progress') || qs.find((q) => q.status === 'intake') || qs[0] || null);
      setLoading(false);
    })();
  }, []);

  const loadItems = useCallback(async () => {
    if (!vendorId) return setItems([]);
    const page = await base44.entities.EvidenceItem.filter({ vendor_id: vendorId }, { sort: '-created_date', limit: 100 });
    setItems(page.items);
  }, [vendorId]);

  useEffect(() => { loadItems(); }, [loadItems]);

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" /></div>;
  }

  const vendor = vendors.find((v) => v.id === vendorId);
  const isAdmin = user?.role === 'admin';

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-sidebar px-6 py-4 text-sidebar-foreground">
        <div className="mx-auto flex max-w-[860px] items-center justify-between gap-3">
          <div>
            <p className="font-heading text-[15px] font-semibold">Vendor portal</p>
            <p className="text-[11px] opacity-60">Healthcare (US) Module</p>
          </div>
          {isAdmin ? (
            <select value={vendorId} onChange={(e) => setVendorId(e.target.value)} className="rounded-[3px] bg-white px-2 py-1 text-[12px] text-foreground">
              <option value="">Preview as vendor…</option>
              {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          ) : (
            <p className="text-[12px]">{vendor?.name}</p>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-[860px] space-y-4 px-6 py-6">
        {isAdmin && <EngagementTracker />}
        {!vendor ? (
          <div className="rounded-lg border border-border bg-card p-4 text-[12.5px] text-muted-foreground">
            No vendor account is linked to {user?.email}. Ask the compliance team to add this email as the vendor contact.
          </div>
        ) : (
          <>
            <AssignedQuestionnaire questionnaire={questionnaire} items={items} />
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-[14px] font-semibold text-foreground">Your evidence ({items.length})</h2>
              <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-[3px] bg-primary px-3 py-1.5 text-[12px] font-medium text-primary-foreground">
                <Upload className="h-3.5 w-3.5" /> Upload evidence
              </button>
            </div>
            {items.length === 0 && <p className="text-[12.5px] text-muted-foreground">You have not submitted any evidence yet.</p>}
            {items.map((i) => <EvidenceCard key={i.id + i.updated_date} item={i} onChanged={loadItems} />)}
            <UploadEvidenceDialog open={open} onOpenChange={setOpen} vendor={vendor} questionnaire={questionnaire} onDone={loadItems} />
          </>
        )}
      </main>
    </div>
  );
}