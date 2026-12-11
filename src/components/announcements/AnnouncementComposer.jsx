import { Button } from '@/components/ui/button';
import { CheckCircle2 } from 'lucide-react';

const MAX = 3000;

export default function AnnouncementComposer({
  pages,
  organizationId,
  onOrganizationChange,
  text,
  onTextChange,
  onPublish,
  busy,
  result,
  error,
}) {
  const remaining = MAX - text.length;
  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="border-b border-border px-4 py-3">
        <h2 className="text-[13px] font-medium tracking-[-0.01em] text-foreground">New announcement</h2>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">
          Publishes as a public text post on the company page.
        </p>
      </div>
      <div className="space-y-3 px-4 py-4">
        {pages.length > 1 && (
          <label className="block">
            <span className="mb-1 block text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Company page</span>
            <select
              value={organizationId}
              onChange={(e) => onOrganizationChange(e.target.value)}
              className="h-9 w-full rounded-[3px] border border-input bg-card px-2 text-[12.5px] text-foreground"
            >
              {pages.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </label>
        )}
        <textarea
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          rows={7}
          placeholder="What is new at the company?"
          className="w-full rounded-[3px] border border-input bg-card px-3 py-2 text-[12.5px] leading-relaxed text-foreground outline-none focus:ring-1 focus:ring-ring"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`font-mono text-[11px] ${remaining < 0 ? 'text-[hsl(var(--theme-destructive-text-1))]' : 'text-muted-foreground'}`}>
            {remaining} characters left
          </span>
          <Button onClick={onPublish} disabled={busy || !text.trim() || remaining < 0}>
            {busy ? 'Publishing…' : 'Publish to LinkedIn'}
          </Button>
        </div>
        {error && <p className="text-[11.5px] leading-snug text-[hsl(var(--theme-destructive-text-1))]">{error}</p>}
        {result?.posted && (
          <p className="flex items-center gap-1.5 text-[11.5px] text-[hsl(var(--theme-primary-text-1))]">
            <CheckCircle2 className="h-3.5 w-3.5" /> Published.
            {result.post_url && (
              <a href={result.post_url} target="_blank" rel="noreferrer" className="underline">View post</a>
            )}
          </p>
        )}
      </div>
    </section>
  );
}