import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ShieldCheck, ShieldAlert, CalendarClock } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import StatusPill from '@/components/StatusPill';
import { fmtDate, daysUntil, fmtDateTime } from '@/lib/format';
import { PLATFORM_LABEL } from '@/lib/constants';
import { listAll } from '@/lib/listAll';

export default function TrustView() {
  const { token } = useParams();
  const [share, setShare] = useState(null);
  const [agents, setAgents] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [attestations, setAttestations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [s, a, p, att] = await Promise.all([
        base44.entities.TrustPageShare.filter({ token }),
        listAll(base44.entities.Agent),
        listAll(base44.entities.Policy),
        listAll(base44.entities.Attestation),
      ]);
      if (cancelled) return;
      const record = s[0] || null;
      setShare(record);
      setAgents(a);
      setPolicies(p);
      setAttestations(att);
      setLoading(false);

      if (record && record.status === 'active' && daysUntil(record.expires_date) >= 0) {
        await base44.entities.AccessLogEntry.create({
          share_id: record.id,
          share_label: record.label,
          viewer_name: 'Trust page viewer',
          viewer_org: record.created_for || 'Hospital reviewer',
          viewer_domain: '—',
          action: 'view',
          resource: 'Trust page',
          ip_hint: 'logged at edge',
        });
        await base44.entities.TrustPageShare.update(record.id, {
          view_count: (record.view_count || 0) + 1,
          last_viewed_at: new Date().toISOString(),
        });
      }
    })().catch(() => setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (loading) return <div className="flex min-h-screen items-center justify-center text-[12px] text-muted-foreground">Opening the shared pack…</div>;

  if (!share) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
        <ShieldAlert className="h-5 w-5 text-[#B42318]" />
        <p className="text-[14px] text-foreground">This link does not exist.</p>
        <p className="max-w-sm text-[12px] text-muted-foreground">Ask the vendor for a current Trust Page link. Links are time-limited and can be revoked.</p>
      </div>
    );
  }

  const revoked = share.status === 'revoked';
  const expired = share.status !== 'active' || daysUntil(share.expires_date) < 0;
  if (expired) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
        <CalendarClock className="h-5 w-5 text-[#8A4B12]" />
        <p className="text-[14px] text-foreground">{revoked ? 'This Trust Page link has been revoked.' : 'This Trust Page link has expired.'}</p>
        <p className="max-w-sm text-[12px] text-muted-foreground">
          {revoked
            ? `${share.label} · access withdrawn by the vendor. Request a new link; access is never restored silently.`
            : `${share.label} · expired ${fmtDate(share.expires_date)}. Request a new link from the vendor; access is never extended silently.`}
        </p>
      </div>
    );
  }

  const activeAgents = agents.filter((a) => a.status !== 'retired');
  const phiAgents = activeAgents.filter((a) => a.phi_capable);
  const approved = policies.filter((p) => !p.is_addon && (p.status === 'approved' || p.status === 'delivered'));

  return (
    <div className="min-h-screen bg-muted">
      <header className="border-b border-border bg-sidebar px-6 py-5">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-sidebar-primary" />
            <div>
              <p className="font-display text-[18px] leading-none text-white">Venus Shield</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-white/40">Trust page · read-only</p>
            </div>
          </div>
          <p className="font-mono text-[10.5px] text-white/50">expires {fmtDate(share.expires_date)} · never PHI</p>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-8">
        <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">{share.created_for}</p>
        <h1 className="mt-1.5 font-display text-[30px] leading-tight tracking-[-0.015em] text-foreground">Meridian Health AI — AI governance summary</h1>
        <p className="mt-2 max-w-2xl text-[12.5px] leading-relaxed text-muted-foreground">
          Read-only evidence for the vendor review. Agent metadata, policy versions and attestation dates only. Shield stores no PHI and
          sits outside the production request path.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Agents in scope', activeAgents.length],
            ['PHI-capable', phiAgents.length],
            ['Policies approved', `${approved.length}/6`],
            ['Attestations', attestations.length],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg border border-border bg-white px-3 py-2.5">
              <p className="text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
              <p className="mt-1 font-mono text-[19px] text-foreground">{value}</p>
            </div>
          ))}
        </div>

        <section className="mt-6 overflow-hidden rounded-lg border border-border bg-white">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-[13px] font-medium text-foreground">Agent register</h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Metadata only · no prompts, no patient data</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead>
                <tr className="border-b border-border bg-muted text-left">
                  {['Agent', 'Platform', 'PHI', 'Owner', 'Last attested'].map((h) => (
                    <th key={h} className="px-4 py-2 text-[9.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {activeAgents.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-2 font-mono text-[11.5px] text-foreground">{a.name}</td>
                    <td className="px-4 py-2 text-[11px] text-muted-foreground">{PLATFORM_LABEL[a.platform] || a.platform}</td>
                    <td className="px-4 py-2">{a.phi_capable ? <StatusPill tone="warning">PHI</StatusPill> : <span className="text-[11px] text-muted-foreground">No</span>}</td>
                    <td className="px-4 py-2 text-[11px] text-muted-foreground">{a.owner_name || 'unassigned'}</td>
                    <td className="px-4 py-2 font-mono text-[10.5px] text-muted-foreground">{a.last_attested_date ? fmtDate(a.last_attested_date) : 'never'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-4 overflow-hidden rounded-lg border border-border bg-white">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-[13px] font-medium text-foreground">Policy pack</h2>
          </div>
          <ul className="divide-y divide-border">
            {approved.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div>
                  <p className="text-[12px] text-foreground"><span className="mr-1.5 font-mono text-[10px] text-muted-foreground">{p.code}</span>{p.title}</p>
                  <p className="text-[10.5px] text-muted-foreground">{p.owner_name} · approved {fmtDate(p.approval_date)} · {p.current_version}</p>
                </div>
                <StatusPill tone={p.status === 'delivered' ? 'ok' : 'accent'}>{p.status}</StatusPill>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-4 rounded-lg border border-border bg-white px-4 py-3">
          <h2 className="text-[13px] font-medium text-foreground">Recent attestations</h2>
          <ul className="mt-2 divide-y divide-border">
            {attestations.slice(0, 5).map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-2 py-2">
                <span className="font-mono text-[11.5px] text-foreground">{a.agent_name}</span>
                <span className="text-[10.5px] text-muted-foreground">{a.attested_by} · {fmtDate(a.attestation_date)}</span>
              </li>
            ))}
          </ul>
        </section>

        <p className="mt-6 border-t border-border pt-4 text-[10.5px] leading-relaxed text-muted-foreground">
          This page is compliance documentation, not legal advice. Access is logged with timestamp and viewer. Shield is read-only and
          metadata-first: it is never in the production request path and stores no PHI. Shared {fmtDateTime(share.created_date)}.
        </p>
      </main>
    </div>
  );
}