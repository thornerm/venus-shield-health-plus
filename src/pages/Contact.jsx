import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PublicShell from '@/components/PublicShell';

const input =
  'w-full rounded-[3px] border border-border bg-white px-2.5 py-2 text-[13px] text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15';
const label = 'mb-1 block text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground';
const EMPTY = { name: '', work_email: '', company: '', hospital_review: '' };

export default function Contact() {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await base44.entities.DemoRequest.create({
        name: form.name.trim(),
        work_email: form.work_email.trim(),
        company: form.company.trim(),
        hospital_review: form.hospital_review.trim(),
        status: 'new',
      });
      base44.analytics.track({ eventName: 'demo_request_submitted' });
      if (typeof window !== 'undefined' && window.gtag) {
        window.gtag('event', 'conversion', {
          send_to: 'AW-18623333163/yDOoCLDZjcgdEKuGprBF',
        });
      }
      setSent(true);
      setForm(EMPTY);
    } catch (e) {
      setError(e?.message || 'The request could not be sent. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicShell>
      <h1 className="font-display text-[34px] leading-tight text-foreground">Request a readiness review</h1>
      <p className="mt-4 max-w-[62ch] text-[14px] leading-relaxed text-muted-foreground">
        Tell us about the hospital review you are facing and we will come back with the evidence gaps we would close first.
      </p>

      {sent ? (
        <div className="mt-8 rounded-lg border border-border bg-card p-5">
          <p className="text-[13px] font-medium text-foreground">Request received.</p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
            We will reply to your work email within one business day.
          </p>
          <button
            onClick={() => setSent(false)}
            className="mt-3 rounded-[3px] border border-border px-3 py-1.5 text-[12px] text-foreground hover:bg-muted"
          >
            Send another request
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-3 rounded-lg border border-border bg-card p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="name">
                Name
              </label>
              <input id="name" required value={form.name} onChange={set('name')} placeholder="Your name" className={input} />
            </div>
            <div>
              <label className={label} htmlFor="work_email">
                Work email
              </label>
              <input
                id="work_email"
                type="email"
                required
                value={form.work_email}
                onChange={set('work_email')}
                placeholder="you@company.com"
                className={input}
              />
            </div>
          </div>

          <div>
            <label className={label} htmlFor="company">
              Company
            </label>
            <input id="company" value={form.company} onChange={set('company')} placeholder="Company name" className={input} />
          </div>

          <div>
            <label className={label} htmlFor="hospital_review">
              The hospital review you are facing
            </label>
            <textarea
              id="hospital_review"
              rows={4}
              value={form.hospital_review}
              onChange={set('hospital_review')}
              placeholder="Which review, which committee, and when it is due"
              className={input}
            />
          </div>

          {error && <p className="text-[11.5px] text-[hsl(var(--theme-destructive-text-1))]">{error}</p>}

          <button
            type="submit"
            disabled={busy || !form.name.trim() || !form.work_email.trim()}
            className="inline-flex items-center gap-1.5 rounded-[3px] bg-primary px-4 py-2 text-[12.5px] font-medium text-primary-foreground disabled:opacity-40"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Request a review
          </button>
        </form>
      )}
    </PublicShell>
  );
}