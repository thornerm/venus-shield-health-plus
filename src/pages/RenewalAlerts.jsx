import { useCallback, useEffect, useState } from 'react';
import { BellRing, Clock3 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import PageHeader from '@/components/PageHeader';
import NotificationList from '@/components/alerts/NotificationList';
import RenewalTaskList from '@/components/alerts/RenewalTaskList';
import { addDays, daysUntil, isoDate } from '@/lib/format';
import { listAll } from '@/lib/listAll';

function extendOneYear(dateString) {
  const base = dateString ? new Date(`${dateString.slice(0, 10)}T00:00:00Z`) : new Date();
  base.setUTCFullYear(base.getUTCFullYear() + 1);
  return base.toISOString().slice(0, 10);
}

export default function RenewalAlerts() {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [bindings, setBindings] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [n, t, b] = await Promise.all([
      listAll(base44.entities.Notification),
      listAll(base44.entities.RenewalTask),
      listAll(base44.entities.AgentPolicyBinding),
    ]);
    setNotifications(n.slice().sort((x, y) => new Date(y.created_date) - new Date(x.created_date)));
    setTasks(t.slice().sort((x, y) => (x.status === 'done' ? 1 : 0) - (y.status === 'done' ? 1 : 0)));
    setBindings(b);
    setLoading(false);
  }, []);

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, [load]);

  const markRead = async (n) => {
    await base44.entities.Notification.update(n.id, { status: 'read', acknowledged_date: isoDate() });
    await load();
  };

  const recordRenewal = async (n, binding) => {
    await base44.entities.AgentPolicyBinding.update(binding.id, {
      renewal_status: 'current',
      expires_date: extendOneYear(binding.expires_date),
    });

    const open = tasks.filter((t) => t.binding_id === binding.id && t.status !== 'done');
    if (open.length) {
      await base44.entities.RenewalTask.bulkUpdate(
        open.map((t) => ({ id: t.id, status: 'done', completed_date: isoDate() }))
      );
    }
    const unread = notifications.filter((x) => x.binding_id === binding.id && x.status === 'unread');
    if (unread.length) {
      await base44.entities.Notification.bulkUpdate(
        unread.map((x) => ({ id: x.id, status: 'read', acknowledged_date: isoDate() }))
      );
    }

    await load();
    toast({
      title: 'Renewal recorded',
      description: `${binding.policy_code} on ${binding.agent_name} now expires ${extendOneYear(binding.expires_date)}. Open renewal tasks closed and the escalation stops.`,
    });
  };

  const completeTask = async (task) => {
    await base44.entities.RenewalTask.update(task.id, { status: 'done', completed_date: isoDate() });
    await load();
  };

  const unread = notifications.filter((n) => n.status === 'unread').length;
  const escalated = notifications.filter((n) => n.category === 'escalation').length;
  const openTasks = tasks.filter((t) => t.status !== 'done').length;
  const watched = bindings.filter((b) => {
    if (!b.expires_date || b.status !== 'bound' || b.renewal_status === 'renewed') return false;
    const left = daysUntil(b.expires_date);
    return left !== null && left <= 30;
  }).length;

  const tiles = [
    { icon: BellRing, label: 'Unread alerts', value: unread, note: 'Owner notices first, manager escalation after 7 days.' },
    { icon: BellRing, label: 'Escalations raised', value: escalated, note: 'Each escalation carries a renewal task.' },
    { icon: Clock3, label: 'Bindings in 30-day window', value: watched, note: 'Bound policies with an expiry inside 30 days.' },
    { icon: Clock3, label: 'Open renewal tasks', value: openTasks, note: 'Assigned to the agent owner’s manager.' },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Automation · daily check at 08:00 PT"
        title="Renewal alerts"
        description="Each morning the workspace checks every bound policy for an expiry inside 30 days, notifies the agent’s owner, and escalates to their manager with a renewal task if seven days pass without a renewal."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-lg border border-border bg-card p-3.5">
            <t.icon className="h-3.5 w-3.5 text-muted-foreground" />
            <p className="mt-2 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{t.label}</p>
            <p className="mt-1 font-mono text-[20px] leading-none text-foreground">{t.value}</p>
            <p className="mt-1.5 text-[10.5px] leading-snug text-muted-foreground">{t.note}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr]">
        <section className="rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-[13px] font-medium text-foreground">Notifications</h2>
            <span className="text-[10.5px] text-muted-foreground">owner → manager</span>
          </div>
          {loading ? (
            <p className="px-4 py-8 text-center text-[12px] text-muted-foreground">Loading…</p>
          ) : (
            <NotificationList
              notifications={notifications}
              bindings={bindings}
              onRead={markRead}
              onRenew={recordRenewal}
            />
          )}
        </section>

        <section className="rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-[13px] font-medium text-foreground">Renewal tasks</h2>
            <span className="text-[10.5px] text-muted-foreground">created on escalation</span>
          </div>
          {loading ? (
            <p className="px-4 py-8 text-center text-[12px] text-muted-foreground">Loading…</p>
          ) : (
            <RenewalTaskList tasks={tasks} onDone={completeTask} />
          )}
        </section>
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
        Schedule: daily at 08:00 America/Los_Angeles via the “Binding expiry watch” workflow. A binding leaves the cycle as soon as
        a renewal is recorded here — or by extending <span className="font-mono text-[10.5px]">expires_date</span> on the binding
        itself. Window checked today: {isoDate()} to {addDays(30)}.
      </p>
    </div>
  );
}