import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, LineChart, Line, Cell,
} from 'recharts';
import { Gauge, TrendingUp, Clock, Users } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import StatusPill from '@/components/StatusPill';
import { fmtDate } from '@/lib/format';
import { listAll } from '@/lib/listAll';

const TARGETS = { days: 15, agents: 5, unblocked: 60, hours: 35 };

const mean = (values) => (values.length ? values.reduce((s, v) => s + v, 0) / values.length : 0);
const oneDecimal = (n) => (Number.isFinite(n) ? Number(n.toFixed(1)) : 0);

function KpiCard({ icon: Icon, label, value, suffix, target, note, tone }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-start justify-between">
        <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground">{label}</p>
        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
      </div>
      <div className="mt-2.5 flex items-baseline gap-1.5">
        <span className={`font-mono text-[26px] leading-none tracking-[-0.02em] ${tone || 'text-foreground'}`}>{value}</span>
        {suffix && <span className="text-[12px] text-muted-foreground">{suffix}</span>}
      </div>
      <div className="mt-2 flex items-center justify-between text-[10.5px]">
        <span className="text-muted-foreground">target {target}</span>
        <StatusPill tone={tone === 'text-[#B42318]' ? 'critical' : tone === 'text-[#B54708]' ? 'warning' : 'ok'}>
          {tone === 'text-[#B42318]' ? 'off target' : tone === 'text-[#B54708]' ? 'watch' : 'on target'}
        </StatusPill>
      </div>
      <p className="mt-2 text-[11px] leading-snug text-muted-foreground">{note}</p>
    </div>
  );
}

export default function Kpis() {
  const [sprints, setSprints] = useState([]);
  const [outcomes, setOutcomes] = useState([]);
  const [questionnaires, setQuestionnaires] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [s, o, q] = await Promise.all([
      listAll(base44.entities.SprintMetric),
      listAll(base44.entities.DealOutcome),
      listAll(base44.entities.Questionnaire),
    ]);
    setSprints(s.sort((a, b) => new Date(a.kickoff_date) - new Date(b.kickoff_date)));
    setOutcomes(o);
    setQuestionnaires(q);
    setLoading(false);
  }, []);

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, [load]);

  const computed = useMemo(() => {
    const completed = sprints.filter((s) => s.business_days_to_pack);
    const decided = sprints.filter((s) => ['approved', 'follow_up', 'rejected'].includes(s.outcome));
    const approved = decided.filter((s) => s.outcome === 'approved');
    return {
      days: oneDecimal(mean(completed.map((s) => s.business_days_to_pack))),
      agents: oneDecimal(mean(sprints.map((s) => s.agents_first_7_days || 0))),
      unblocked: decided.length ? Math.round((approved.length / decided.length) * 100) : 0,
      hours: oneDecimal(mean(sprints.map((s) => s.consultant_hours || 0))),
    };
  }, [sprints]);

  const supportThisMonth = questionnaires.filter((q) => {
    const received = new Date(q.received_date || q.created_date);
    return (Date.now() - received.getTime()) / 86400000 <= 30;
  }).length;

  if (loading) return <div className="py-20 text-center text-[12px] text-muted-foreground">Loading KPI instrumentation…</div>;

  return (
    <div>
      <PageHeader
        eyebrow="PRD §13 · year-1 targets"
        title="KPIs"
        description="Four measures decide whether the Module works: how fast a pack ships, how many agents surface early, whether the committee moves, and what the sprint costs in consultant time."
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Clock}
          label="Kickoff → evidence pack"
          value={computed.days}
          suffix="business days"
          target={`${TARGETS.days} days`}
          tone={computed.days <= TARGETS.days ? 'text-[#067647]' : computed.days <= TARGETS.days + 3 ? 'text-[#B54708]' : 'text-[#B42318]'}
          note="Mean across completed sprints. Clock starts at signed SOW, stops at pack export."
        />
        <KpiCard
          icon={TrendingUp}
          label="Agents found in first 7 days"
          value={computed.agents}
          suffix="agents"
          target={`${TARGETS.agents} agents`}
          tone={computed.agents >= TARGETS.agents ? 'text-[#067647]' : 'text-[#B54708]'}
          note="Includes manual entries. A low number means discovery, not inventory, is the bottleneck."
        />
        <KpiCard
          icon={Gauge}
          label="Sprints unblocked"
          value={computed.unblocked}
          suffix="%"
          target={`${TARGETS.unblocked}%`}
          tone={computed.unblocked >= TARGETS.unblocked ? 'text-[#067647]' : 'text-[#B54708]'}
          note="Approved committee decisions over sprints with a logged outcome."
        />
        <KpiCard
          icon={Users}
          label="Consultant hours / sprint"
          value={computed.hours}
          suffix="hours"
          target={`${TARGETS.hours} hours`}
          tone={computed.hours <= TARGETS.hours ? 'text-[#067647]' : 'text-[#B54708]'}
          note="Delivery cost per sprint. Library reuse is the only lever that moves it durably."
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[13px] font-medium text-foreground">Kickoff to pack, per sprint</h2>
            <span className="font-mono text-[10.5px] text-muted-foreground">target line 15</span>
          </div>
          <div className="mt-3 h-[190px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sprints} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#EEF0F1" />
                <XAxis dataKey="sprint_name" tick={{ fontSize: 9, fill: '#6b7280' }} tickLine={false} axisLine={{ stroke: '#E4E7E9' }} tickFormatter={(v) => v.split(' ')[0]} />
                <YAxis tick={{ fontSize: 9, fill: '#6b7280' }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4, border: '1px solid #E4E7E9' }} />
                <ReferenceLine y={TARGETS.days} stroke="#B54708" strokeDasharray="3 3" />
                <Bar dataKey="business_days_to_pack" name="business days" radius={[2, 2, 0, 0]}>
                  {sprints.map((s) => (
                    <Cell key={s.id} fill={!s.business_days_to_pack ? '#CBD2D6' : s.business_days_to_pack <= TARGETS.days ? '#0E6E62' : '#B54708'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[13px] font-medium text-foreground">Agents discovered in the first 7 days</h2>
            <span className="font-mono text-[10.5px] text-muted-foreground">target line 5</span>
          </div>
          <div className="mt-3 h-[190px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sprints} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#EEF0F1" />
                <XAxis dataKey="sprint_name" tick={{ fontSize: 9, fill: '#6b7280' }} tickLine={false} axisLine={{ stroke: '#E4E7E9' }} tickFormatter={(v) => v.split(' ')[0]} />
                <YAxis tick={{ fontSize: 9, fill: '#6b7280' }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4, border: '1px solid #E4E7E9' }} />
                <ReferenceLine y={TARGETS.agents} stroke="#B54708" strokeDasharray="3 3" />
                <Bar dataKey="agents_first_7_days" name="agents" fill="#1F6F8B" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[13px] font-medium text-foreground">Consultant hours per sprint</h2>
            <span className="font-mono text-[10.5px] text-muted-foreground">target line 35</span>
          </div>
          <div className="mt-3 h-[170px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sprints} margin={{ top: 6, right: 10, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#EEF0F1" />
                <XAxis dataKey="sprint_name" tick={{ fontSize: 9, fill: '#6b7280' }} tickLine={false} axisLine={{ stroke: '#E4E7E9' }} tickFormatter={(v) => v.split(' ')[0]} />
                <YAxis tick={{ fontSize: 9, fill: '#6b7280' }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4, border: '1px solid #E4E7E9' }} />
                <ReferenceLine y={TARGETS.hours} stroke="#B54708" strokeDasharray="3 3" />
                <Line type="monotone" dataKey="consultant_hours" name="hours" stroke="#0E6E62" strokeWidth={1.8} dot={{ r: 2.5, fill: '#0E6E62' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-lg border border-border bg-card p-4">
          <h2 className="text-[13px] font-medium text-foreground">Evidence coverage</h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Pack coverage at export, per sprint.</p>
          <div className="mt-3 space-y-2.5">
            {sprints.map((s) => (
              <div key={s.id} className="flex items-center gap-2">
                <span className="w-[92px] shrink-0 truncate font-mono text-[10px] text-muted-foreground">{s.sprint_name.split(' ')[1] || s.sprint_name}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full bg-primary" style={{ width: `${s.pack_coverage_percent || 0}%` }} />
                </div>
                <span className="w-8 text-right font-mono text-[10.5px] text-foreground">{s.pack_coverage_percent || 0}%</span>
              </div>
            ))}
          </div>
          <div className="mt-4 border-t border-border pt-2.5">
            <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Decisions logged</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {outcomes.map((o) => (
                <StatusPill key={o.id} tone={o.outcome === 'approved' ? 'ok' : o.outcome === 'follow_up' ? 'warning' : o.outcome === 'rejected' ? 'critical' : 'neutral'}>
                  {o.hospital_name.split(' ')[0]} · {o.outcome.replace('_', ' ')}
                </StatusPill>
              ))}
            </div>
          </div>
        </section>
      </div>

      <section className="mt-5 overflow-hidden rounded-lg border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-[13px] font-medium text-foreground">Sprint ledger</h2>
          <span className="text-[11px] text-muted-foreground">{supportThisMonth} questionnaire(s) supported in the last 30 days · fair use 3</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <thead>
              <tr className="border-b border-border bg-muted text-left">
                {['Sprint', 'Client', 'Kickoff', 'Pack', 'Days', 'Agents / 7d', 'Hours', 'Coverage', 'Outcome'].map((h) => (
                  <th key={h} className="px-4 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sprints.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-2.5 font-mono text-[11.5px] text-foreground">{s.sprint_name}</td>
                  <td className="px-4 py-2.5 text-[11.5px] text-muted-foreground">{s.client_name}</td>
                  <td className="px-4 py-2.5 text-[11px] text-muted-foreground">{fmtDate(s.kickoff_date)}</td>
                  <td className="px-4 py-2.5 text-[11px] text-muted-foreground">{s.pack_date ? fmtDate(s.pack_date) : '—'}</td>
                  <td className="px-4 py-2.5 font-mono text-[11.5px] text-foreground">{s.business_days_to_pack ?? '—'}</td>
                  <td className="px-4 py-2.5 font-mono text-[11.5px] text-foreground">{s.agents_first_7_days ?? '—'}</td>
                  <td className="px-4 py-2.5 font-mono text-[11.5px] text-foreground">{s.consultant_hours ?? '—'}</td>
                  <td className="px-4 py-2.5 font-mono text-[11.5px] text-muted-foreground">{s.pack_coverage_percent ?? '—'}%</td>
                  <td className="px-4 py-2.5">
                    <StatusPill tone={s.outcome === 'approved' ? 'ok' : s.outcome === 'follow_up' ? 'warning' : s.outcome === 'rejected' ? 'critical' : 'neutral'}>
                      {s.outcome}
                    </StatusPill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-5 rounded-lg border border-border bg-card p-4">
        <h2 className="text-[13px] font-medium text-foreground">Instrumentation</h2>
        <p className="mt-0.5 text-[11px] text-muted-foreground">Where each number comes from, and what must be recorded to keep it honest.</p>
        <div className="mt-2.5 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
          {[
            ['Kickoff → pack', 'SprintMetric.kickoff_date → pack_date, business days excluding weekends and federal holidays.'],
            ['Agents first 7 days', 'Agent.discovered_date minus SprintMetric.kickoff_date ≤ 7 calendar days. Includes manual entries.'],
            ['Deals unblocked', 'DealOutcome logged approved / all sprints with a decided outcome. Pending never counts.'],
            ['Consultant hours', 'Time entries per sprint, rolling up policy generation, questionnaire review and pack QA.'],
            ['Library reuse', 'Answer.reuse_count incremented on every intake match — the leading indicator for hours.'],
            ['Review-window adherence', 'Questionnaire.submitted_date at or before due_date; breach reason captured in notes.'],
          ].map(([k, v]) => (
            <div key={k} className="border-b border-dashed border-border pb-1.5">
              <p className="text-[11.5px] text-foreground">{k}</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{v}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}