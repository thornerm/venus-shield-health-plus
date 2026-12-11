import { useRef, useState } from 'react';
import { ExternalLink, FileJson2, Trash2, Upload } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { parseGraphifyGraph } from '@/lib/graphify';
import { fmtDate } from '@/lib/format';

export default function GraphifyPanel({ snapshot, onImported, onCleared }) {
  const { toast } = useToast();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const parsed = parseGraphifyGraph(JSON.parse(await file.text()));
      if (!parsed.nodes.length) throw new Error('That file has no graph nodes');
      const me = await base44.auth.me().catch(() => null);
      const payload = {
        label: file.name.replace(/\.json$/i, ''),
        source: 'cli',
        imported_by: me?.email || '',
        imported_at: new Date().toISOString(),
        node_count: parsed.nodes.length,
        link_count: parsed.links.length,
        truncated: parsed.truncated,
        nodes: parsed.nodes,
        links: parsed.links,
      };
      const saved = snapshot
        ? { ...payload, id: snapshot.id, ...(await base44.entities.GraphifySnapshot.update(snapshot.id, payload)) }
        : await base44.entities.GraphifySnapshot.create(payload);
      onImported(saved);
      toast({
        title: 'Graphify graph imported',
        description: `${parsed.nodes.length} nodes and ${parsed.links.length} edges are now the network.`,
      });
    } catch (error) {
      toast({
        title: 'Import failed',
        description: error.message || 'That file is not a Graphify graph.json.',
        variant: 'destructive',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleClear = async () => {
    if (!snapshot) return;
    setBusy(true);
    await base44.entities.GraphifySnapshot.delete(snapshot.id);
    onCleared();
    setBusy(false);
    toast({ title: 'Graphify graph removed' });
  };

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-[13px] font-medium text-foreground">
            <FileJson2 className="h-3.5 w-3.5 text-muted-foreground" /> Graphify topology
          </h2>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
            Import the <span className="font-mono text-[10.5px]">graph.json</span> Graphify writes to{' '}
            <span className="font-mono text-[10.5px]">graphify-out/</span>. Its nodes become the network, and every node an agent can
            reach is coloured by that agent's threat level.
          </p>
        </div>
        <a
          href="https://docs.graphify.com/concepts/outputs"
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-1 text-[10.5px] text-primary hover:underline"
        >
          Graphify docs <ExternalLink className="h-2.5 w-2.5" />
        </a>
      </div>

      {snapshot ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-border bg-muted px-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-[12px] text-foreground">{snapshot.label}</p>
            <p className="mt-0.5 text-[10.5px] text-muted-foreground">
              {snapshot.node_count || 0} nodes · {snapshot.link_count || 0} edges · imported {fmtDate(snapshot.imported_at)}
              {snapshot.truncated ? ' · trimmed to the largest 150 nodes' : ''}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-[3px] border border-border bg-card px-2.5 py-1 text-[11px] text-foreground hover:bg-muted disabled:opacity-50"
            >
              <Upload className="h-3 w-3" /> Replace
            </button>
            <button
              onClick={handleClear}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-[3px] border border-border bg-card px-2.5 py-1 text-[11px] text-muted-foreground hover:text-[hsl(var(--theme-destructive-text-1))] disabled:opacity-50"
            >
              <Trash2 className="h-3 w-3" /> Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="mt-3 inline-flex items-center gap-2 rounded-[3px] bg-primary px-3 py-1.5 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          <Upload className="h-3.5 w-3.5" /> {busy ? 'Importing…' : 'Import graph.json'}
        </button>
      )}

      <input ref={inputRef} type="file" accept=".json,application/json" onChange={handleFile} className="hidden" />
    </div>
  );
}