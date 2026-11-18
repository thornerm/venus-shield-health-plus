import { useCallback, useEffect, useMemo, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import MemberTable from '@/components/team/MemberTable';
import InviteMemberDialog from '@/components/team/InviteMemberDialog';

const rows = (r) => (Array.isArray(r) ? r : r?.items || []);

export default function Team() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [members, setMembers] = useState(null);
  const [logs, setLogs] = useState([]);
  const [actions, setActions] = useState([]);
  const [open, setOpen] = useState(false);
  const isAdmin = user?.role === 'admin';

  const load = useCallback(async () => {
    const [m, l, a] = await Promise.all([
      base44.entities.User.list('-created_date', 200),
      base44.entities.EvidenceAccessLog.list('-created_date', 500),
      base44.entities.ActionRecord.list('-created_date', 500),
    ]);
    setMembers(rows(m));
    setLogs(rows(l));
    setActions(rows(a));
  }, []);

  useEffect(() => { if (isAdmin) load(); }, [isAdmin, load]);

  const activity = useMemo(() => {
    const map = {};
    const touch = (email, key, at) => {
      const k = (email || '').toLowerCase();
      if (!k) return;
      map[k] = map[k] || { views: 0, actions: 0, last: null };
      map[k][key]++;
      if (!map[k].last || new Date(at) > new Date(map[k].last)) map[k].last = at;
    };
    logs.forEach((l) => touch(l.accessor_email, 'views', l.created_date));
    (members || []).forEach((m) => actions.forEach((r) => {
      if (r.requested_by?.toLowerCase().includes((m.email || '').toLowerCase()) && m.email) touch(m.email, 'actions', r.created_date);
    }));
    return map;
  }, [logs, actions, members]);

  const changeRole = async (m, role) => {
    await base44.entities.User.update(m.id, { role });
    toast({ title: 'Role updated', description: `${m.email} is now ${role}.` });
    load();
  };

  if (!isAdmin) {
    return (
      <div>
        <PageHeader title="Team" description="Only admins can manage the team." />
        <p className="text-sm text-muted-foreground">Ask an admin to change your access.</p>
      </div>
    );
  }
  if (!members) return <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" />;

  const admins = members.filter((m) => m.role === 'admin').length;

  return (
    <div>
      <PageHeader
        eyebrow="Program"
        title="Team & access"
        description="Invite people, set whether they are admins or users, and see how each person has used the platform."
        actions={<Button onClick={() => setOpen(true)}><UserPlus className="mr-2 h-4 w-4" />Invite member</Button>}
      />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Members" value={members.length} />
        <StatCard label="Admins" value={admins} />
        <StatCard label="Users" value={members.length - admins} />
      </div>
      <MemberTable members={members} activity={activity} me={user} onRole={changeRole} />
      <p className="mt-4 text-[12px] text-muted-foreground">Admins can see and change all data, invite people and approve held agent actions. Users work in the platform without admin controls. Pending sign-up requests are handled in the app's App Users settings.</p>
      <InviteMemberDialog open={open} onOpenChange={setOpen} onInvited={(email) => { toast({ title: 'Invite sent', description: email }); load(); }} />
    </div>
  );
}