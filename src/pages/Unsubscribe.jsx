import { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, Loader2, ShieldAlert } from 'lucide-react';

const inPreview = () =>
  window.self !== window.top || /^preview(-sandbox)?--/.test(window.location.hostname);

export default function Unsubscribe() {
  const [state, setState] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    const token = new URLSearchParams(window.location.hash.slice(1)).get('token');
    if (!token) {
      if (inPreview()) {
        setPreview(true);
        setState('done');
      } else {
        setState('invalid');
      }
      return;
    }
    setState('loading');
    fetch('/api/app-emails/unsubscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then((res) => setState(res.ok ? 'done' : res.status === 400 ? 'invalid' : 'error'))
      .catch(() => setState('error'));
  }, [attempt]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-md rounded-lg border border-border border-t-2 border-t-gold bg-card p-8 text-center">
        <div className="mb-5 flex items-center justify-center gap-2 text-primary">
          <ShieldAlert className="h-5 w-5" />
          <span className="text-[13px] font-semibold">Venus Shield</span>
        </div>

        {state === 'loading' && (
          <>
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
            <p className="mt-4 text-[13px] text-muted-foreground">Processing your request…</p>
          </>
        )}

        {state === 'done' && (
          <>
            {preview && <span className="mb-3 inline-block rounded bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Preview</span>}
            <CheckCircle2 className="mx-auto h-9 w-9 text-[hsl(var(--theme-primary-text-1))]" />
            <h1 className="mt-4 text-xl font-semibold text-foreground">You're unsubscribed</h1>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
              You won't receive any more marketing emails from us. Transactional emails, such as receipts and password resets, will still arrive.
            </p>
          </>
        )}

        {state === 'invalid' && (
          <>
            <AlertTriangle className="mx-auto h-9 w-9 text-[hsl(var(--theme-accent-text-1))]" />
            <h1 className="mt-4 text-xl font-semibold text-foreground">This link isn't valid</h1>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
              The unsubscribe link is invalid or incomplete. Please use the link from the most recent email we sent you.
            </p>
          </>
        )}

        {state === 'error' && (
          <>
            <AlertTriangle className="mx-auto h-9 w-9 text-[hsl(var(--theme-destructive-text-1))]" />
            <h1 className="mt-4 text-xl font-semibold text-foreground">Something went wrong</h1>
            <p className="mt-2 text-[13px] text-muted-foreground">We couldn't process your request. Please try again.</p>
            <button onClick={() => setAttempt((n) => n + 1)} className="mt-4 rounded-lg bg-primary px-4 py-2 text-[12.5px] font-medium text-primary-foreground">
              Try again
            </button>
          </>
        )}
      </div>
    </div>
  );
}