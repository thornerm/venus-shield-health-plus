import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const input = 'w-full rounded-[3px] border border-border bg-white px-2.5 py-1.5 text-[12.5px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15';
const label = 'mb-1 block text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground';

export default function GeneratePackageDialog({ open, onOpenChange, template, vendors, agents, onSubmit }) {
  const [vendorId, setVendorId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setVendorId('');
    setAgentId('');
  }, [open]);

  const items = template?.items || [];

  const submit = async () => {
    const vendor = vendors.find((v) => v.id === vendorId);
    if (!vendor || !items.length) return;
    const agent = agents.find((a) => a.id === agentId) || null;
    setBusy(true);
    await onSubmit({ template, vendor, agent });
    setBusy(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[560px] rounded-lg p-0">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="text-[14px] font-medium">Generate package · {template?.name}</DialogTitle>
          <DialogDescription className="text-[11.5px] text-muted-foreground">
            Each item below becomes an evidence request against the vendor, tracked in the inventory until a file is received.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[60vh] space-y-3 overflow-y-auto px-5 py-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={label}>Vendor</label>
              <select value={vendorId} onChange={(e) => setVendorId(e.target.value)} className={input}>
                <option value="">Select vendor…</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>Agent</label>
              <select value={agentId} onChange={(e) => setAgentId(e.target.value)} className={input}>
                <option value="">Not agent-specific</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className={label}>{items.length} documentation item(s)</span>
            <ul className="divide-y divide-border rounded-[3px] border border-border bg-white">
              {items.map((item, index) => (
                <li key={index} className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                  <span className="text-[11.5px] leading-snug text-foreground">{item.title}</span>
                  <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                    {(item.requirement_refs || [])[0] || item.type || ''}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {!vendors.length && (
            <p className="text-[11px] text-muted-foreground">Add a vendor on the Vendors page before generating a package.</p>
          )}
        </div>

        <DialogFooter className="border-t border-border px-5 py-3">
          <button onClick={() => onOpenChange(false)} className="rounded-[3px] border border-border px-3 py-1.5 text-[12px] text-foreground hover:bg-muted">
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={busy || !vendorId || !items.length}
            className="rounded-[3px] bg-primary px-3.5 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40"
          >
            {busy ? 'Generating…' : `Create ${items.length} request(s)`}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}