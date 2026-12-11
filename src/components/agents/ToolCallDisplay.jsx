import { useState } from 'react';
import { CheckCircle2, ChevronRight, Loader2, XCircle } from 'lucide-react';

const parse = (value) => {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

const RUNNING = ['pending', 'running', 'in_progress'];
const FAILED = ['failed', 'error'];

const humanize = (name = '') => name.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export default function ToolCallDisplay({ toolCall }) {
  const [open, setOpen] = useState(false);
  const projection = toolCall.display_projection || {};
  const hidden = projection.hide_details && projection.details_redacted;
  const parsed = parse(toolCall.results);
  const running = RUNNING.includes(toolCall.status);
  const failed =
    FAILED.includes(toolCall.status) ||
    parsed?.success === false ||
    (typeof parsed === 'string' && /error|failed/i.test(parsed));

  const label = running
    ? projection.active_label || 'Looking this up…'
    : failed
      ? projection.error_label || 'Could not complete'
      : projection.label || 'Done';

  const params = parse(toolCall.arguments_string);

  return (
    <div className="mt-2 rounded-[3px] border border-border bg-muted">
      <button
        type="button"
        onClick={() => !hidden && setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[11px] text-muted-foreground"
      >
        {running ? (
          <Loader2 className="h-3 w-3 animate-spin text-primary" />
        ) : failed ? (
          <XCircle className="h-3 w-3 text-[hsl(var(--theme-destructive-text-1))]" />
        ) : (
          <CheckCircle2 className="h-3 w-3 text-primary" />
        )}
        <span className="truncate text-foreground">{humanize(projection.label && hidden ? projection.label : toolCall.name)}</span>
        <span className="truncate">{label}</span>
        {!hidden && <ChevronRight className={`ml-auto h-3 w-3 transition-transform ${open ? 'rotate-90' : ''}`} />}
      </button>

      {open && !hidden && (
        <div className="space-y-2 border-t border-border px-2.5 py-2">
          {params && (
            <div>
              <p className="mb-1 text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Parameters</p>
              <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words font-mono text-[10.5px] leading-relaxed text-foreground">
                {typeof params === 'string' ? params : JSON.stringify(params, null, 2)}
              </pre>
            </div>
          )}
          {parsed !== null && (
            <div>
              <p className="mb-1 text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Result</p>
              <pre className="max-h-52 overflow-auto whitespace-pre-wrap break-words font-mono text-[10.5px] leading-relaxed text-foreground">
                {typeof parsed === 'string' ? parsed : JSON.stringify(parsed, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}