import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { addDays, isoDate } from '@/lib/format';
import { newTrustToken, isTrustToken } from '@/lib/trustToken';

const input = 'w-full rounded-[3px] border border-border bg-white px-2.5 py-1.5 text-[12.5px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15';
const label = 'mb-1 block text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground';

export default function TrustShareDialog({ open, onOpenChange, onCreate, busy }) {
  const [labelValue, setLabelValue] = useState('');
  const [createdFor, setCreatedFor] = useState('');
  const [token, setToken] = useState(newTrustToken);
  const [expiresDate, setExpiresDate] = useState(() => addDays(30));
  const [scope, setScope] = useState('Agent register, policy pack, evidence pack');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const tokenValid = isTrustToken(token);
  const expiresInvalid = !expiresDate || expiresDate < isoDate();

  // Every open starts from a clean, valid form so a failed attempt never blocks a retry.
  useEffect(() => {
    if (!open) return;
    setLabelValue('');
    setCreatedFor('');
    setToken(newTrustToken());
    setExpiresDate(addDays(30));
    setScope('Agent register, policy pack, evidence pack');
    setError('');
    setSubmitting(false);
  }, [open]);

  const submit = async () => {
    setError('');
    setSubmitting(true);
    try {
      const created = await onCreate({ label: labelValue.trim(), created_for: createdFor.trim(), scope, token, expires_date: expiresDate });
      if (created === false) setError('The share was not created. Check the message above and try again.');
    } catch (err) {
      setError(err?.message || 'The share could not be created. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border p-0 sm:max-w-md">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="text-[14px] font-medium text-foreground">Create a Trust Page share</DialogTitle>
          <DialogDescription className="text-[11.5px] leading-relaxed text-muted-foreground">
            Read-only, time-limited, and logged. The page never shows PHI — only agent metadata, policy versions and attestation dates.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 px-5 py-4">
          <div>
            <label className={label}>Label</label>
            <input value={labelValue} onChange={(e) => setLabelValue(e.target.value)} placeholder="Bayview — committee review" className={input} />
          </div>
          <div>
            <label className={label}>Created for</label>
            <input value={createdFor} onChange={(e) => setCreatedFor(e.target.value)} placeholder="Bayview Health AI governance committee" className={input} />
          </div>
          <div>
            <label className={label}>Token</label>
            <div className="flex items-center gap-2">
              <input value={token} readOnly className={`${input} font-mono text-[11.5px]`} />
              <button
                type="button"
                onClick={() => setToken(newTrustToken())}
                className="shrink-0 rounded-[3px] border border-border px-2 py-1.5 text-[11px] text-foreground hover:bg-muted"
              >
                Regenerate
              </button>
            </div>
            <p className="mt-1 text-[10.5px] text-muted-foreground">
              Generated for you, so it cannot be guessed: the public link is /trust/&lt;token&gt;.
            </p>
          </div>
          <div>
            <label className={label}>Expiry date</label>
            <input type="date" min={isoDate()} value={expiresDate} onChange={(e) => setExpiresDate(e.target.value)} className={input} />
            <p className="mt-1 text-[10.5px] text-muted-foreground">
              {expiresInvalid ? 'Choose today or a future date.' : 'Expiry is enforced on the public link, not by convention.'}
            </p>
          </div>
          <div>
            <label className={label}>Scope</label>
            <input value={scope} onChange={(e) => setScope(e.target.value)} className={input} />
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3">
          {error && <p className="mr-auto text-[11px] leading-snug text-[#B42318]">{error}</p>}
          <button onClick={() => onOpenChange(false)} className="rounded-[3px] px-3 py-1.5 text-[12px] text-muted-foreground">Cancel</button>
          <button
            disabled={busy || submitting || !labelValue.trim() || !tokenValid || expiresInvalid}
            onClick={submit}
            className="rounded-[3px] bg-primary px-3.5 py-1.5 text-[12px] font-medium text-primary-foreground disabled:opacity-40"
          >
            {busy || submitting ? 'Creating…' : 'Create link'}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}