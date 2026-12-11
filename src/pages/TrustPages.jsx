import { useCallback, useEffect, useMemo, useState } from 'react';
import { Copy, Link2, Plus, ShieldCheck, Ban, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import StatusPill from '@/components/StatusPill';
import TrustShareDialog from '@/components/trust/TrustShareDialog';
import { fmtDate, fmtDateTime, daysUntil } from '@/lib/format';
import { listAll } from '@/lib/listAll';
import { newTrustToken, isTrustToken } from '@/lib/trustToken';

export default function TrustPages() {
  const { toast } = useToast();
  const [shares, setShares] = useState([]);
  const [logs, setLogs] = useState([]);
  const [agents, setAgents] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [s, l, a] = await Promise.all([
      listAll(base44.entities.TrustPageShare),
      listAll(base44.entities.AccessLogEntry),
      listAll(base44.entities.Agent),
    ]);
    setShares(s);
    setLogs(l);
    setAgents(a);
    setSelectedId((prev) => prev || s[0]?.id || null);
    setLoading(false);
  }, []);

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, [load]);

  const selected = shares.find((s) => s.id === selectedId) || shares[0];
  const shareLogs = useMemo(() => logs.filter((l) => l.share_id === selected?.id), [logs, selected]);

  const createShare = async ({ label, created_for, scope, expires_date, token: requestedToken }) => {
    // Only generator-issued tokens are ever stored; a hand-typed token falls back to a fresh one.
    const token = isTrustToken(requestedToken) ? requestedToken.trim().toLowerCase() : newTrustToken();
    if (shares.some((s) => s.token === token)) {
      toast({ title: 'Token already in use', description: 'Pick a different token for this share.', variant: 'destructive' });
      return false;
    }
    setBusy(true);
    try {
      const created = await base44.entities.TrustPageShare.create({
        label,
        token,
        scope,
        created_for,
        expires_date,
        agent_count: agents.filter((a) => a.status !== 'retired').length,
        status: 'active',
        view_count: 0,
        never_phi: true,
      });
      // Show the saved share from the create response so the link is available immediately.
      setShares((prev) => [created, ...prev]);
      setSelectedId(created.id);
      setDialogOpen(false);
      base44.analytics.track({ eventName: 'trust_page_shared' });
      toast({ title: 'Trust Page created', description: `Expires ${fmtDate(expires_date)} · viewer access is logged.` });
      return true;
    } catch (error) {
      toast({
        title: 'Share not created',
        description: error?.message || 'The trust page share could not be saved. Try again.',
        variant: 'destructive',
      });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async (share) => {
    const url = `${window.location.origin}/trust/${share.token}`;
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: 'Link copied', description: 'Time-limited, read-only, access-logged.' });
    } catch (error) {
      toast({ title: 'Copy failed', description: url, variant: 'destructive' });
    }
  };

  const revoke = async (share) => {
    setBusy(true);
    await base44.entities.TrustPageShare.update(share.id, { status: 'revoked' });
    await load();
    setBusy(false);
    toast({ title: 'Access revoked', description: 'The link returns an expired notice immediately.' });
  };

  if (loading) return <div className="py-20 text-center text-[12px] text-muted-foreground">Loading trust pages…</div>;

  return (
    <div>
      <PageHeader
        eyebrow="Time-limited · read-only · access-logged"
        title="Trust pages"
        description="The share the committee actually opens. Thirty days by default, every view logged, and never a PHI field on the page."
        actions={
          <button onClick={() => setDialogOpen(true)} className="inline-flex items-center gap-2 rounded-[3px] bg-primary px-3.5 py-2 text-[12.5px] font-medium text-primary-foreground hover:opacity-90">
            <Plus className="h-3.5 w-3.5" /> New share
          </button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active shares" value={shares.filter((s) => s.status === 'active').length} tone="ok" hint="Expired links fail closed" />
        <StatCard label="Views logged" value={shares.reduce((s, x) => s + (x.view_count || 0), 0)} hint="Every viewer, timestamp and download" />
        <StatCard label="Expiring in 7 days" value={shares.filter((s) => s.status === 'active' && daysUntil(s.expires_date) <= 7).length} tone="warn" hint="Regenerate before the review window closes" />
        <StatCard label="PHI on share" value="0" hint="Metadata only, by design" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.1fr_1fr]">
        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="flex items-center gap-2 text-[13px] font-medium text-foreground">
              <Link2 className="h-3.5 w-3.5 text-muted-foreground" /> Shares
            </h2>
            <span className="text-[11px] text-muted-foreground">Viewer access log enabled</span>
          </div>
          <ul className="divide-y divide-border">
            {shares.map((s) => {
              const left = daysUntil(s.expires_date);
              const expired = s.status !== 'active' || left < 0;
              return (
                <li key={s.id} className={`px-4 py-3 ${selected?.id === s.id ? 'bg-muted' : ''}`}>
                  <button onClick={() => setSelectedId(s.id)} className="w-full text-left">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-medium text-foreground">{s.label}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">{s.created_for}</p>
                      </div>
                      <StatusPill tone={expired ? 'critical' : 'ok'}>{s.status === 'revoked' ? 'revoked' : left < 0 ? 'expired' : `${left}d left`}</StatusPill>
                    </div>
                    <p className="mt-1.5 text-[10.5px] text-muted-foreground">
                      {s.scope} · {s.view_count} views · last {s.last_viewed_at ? fmtDateTime(s.last_viewed_at) : 'never'}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">{s.token ? `/trust/${s.token} · ` : ''}expires {fmtDate(s.expires_date)}</p>
                  </button>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {s.token && (
                      <>
                        <button onClick={() => copyLink(s)} className="inline-flex items-center gap-1 rounded-[3px] border border-border px-2 py-1 text-[10.5px] text-foreground hover:bg-muted">
                          <Copy className="h-2.5 w-2.5" /> Copy link
                        </button>
                        <Link to={`/trust/${s.token}`} className="inline-flex items-center gap-1 rounded-[3px] border border-border px-2 py-1 text-[10.5px] text-foreground hover:bg-muted">
                          <ExternalLink className="h-2.5 w-2.5" /> Preview
                        </Link>
                      </>
                    )}
                    {s.status === 'active' && (
                      <button onClick={() => revoke(s)} disabled={busy} className="inline-flex items-center gap-1 rounded-[3px] border border-border px-2 py-1 text-[10.5px] text-[#B42318] hover:bg-[#FDF3F2]">
                        <Ban className="h-2.5 w-2.5" /> Revoke
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-[13px] font-medium text-foreground">Access log</h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{selected?.label}</p>
          </div>
          <ul className="divide-y divide-border">
            {shareLogs.map((l) => (
              <li key={l.id} className="flex items-start justify-between gap-2 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="text-[12px] text-foreground">{l.viewer_name}</p>
                  <p className="text-[10.5px] text-muted-foreground">
                    {l.viewer_org} · {l.viewer_domain} · {l.ip_hint}
                  </p>
                  <p className="text-[10.5px] text-muted-foreground">{l.resource}</p>
                </div>
                <div className="shrink-0 text-right">
                  <StatusPill tone={l.action === 'download' ? 'warning' : 'neutral'}>{l.action}</StatusPill>
                  <p className="mt-1 text-[10px] text-muted-foreground">{fmtDateTime(l.created_date)}</p>
                </div>
              </li>
            ))}
            {!shareLogs.length && <li className="px-4 py-6 text-center text-[12px] text-muted-foreground">No views logged yet.</li>}
          </ul>
        </section>
      </div>

      <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-border bg-card px-4 py-3">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <p className="text-[11.5px] leading-relaxed text-muted-foreground">
          The public page renders agent metadata, approved policy versions and attestation dates. It never renders PHI, prompt text or
          customer records, and the link is not searchable. Expiry and revocation are enforced when the page loads.
        </p>
      </div>

      <TrustShareDialog open={dialogOpen} onOpenChange={setDialogOpen} onCreate={createShare} busy={busy} />
    </div>
  );
}