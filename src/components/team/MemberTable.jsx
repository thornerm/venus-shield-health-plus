const ROLE_STYLE = {
  admin: 'bg-primary/10 text-primary ring-primary/20',
  user: 'bg-muted text-muted-foreground ring-border',
};

export default function MemberTable({ members, activity, me, onRole }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card">
      <table className="w-full text-left text-[13px]">
        <thead className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
          <tr>{['Member', 'Role', 'Joined', 'Evidence views', 'Governed actions', 'Last activity'].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody>
          {members.map((m) => {
            const a = activity[(m.email || '').toLowerCase()] || { views: 0, actions: 0, last: null };
            const self = m.id === me.id;
            return (
              <tr key={m.id} className="border-b border-border last:border-0">
                <td className="px-3 py-2">
                  <p className="font-medium">{m.full_name || m.email}{self && <span className="ml-1.5 text-[11px] text-muted-foreground">(you)</span>}</p>
                  <p className="text-[12px] text-muted-foreground">{m.email}</p>
                </td>
                <td className="px-3 py-2">
                  {self ? (
                    <span className={`rounded-[3px] px-2 py-0.5 text-[11px] font-medium capitalize ring-1 ${ROLE_STYLE[m.role] || ROLE_STYLE.user}`}>{m.role}</span>
                  ) : (
                    <select value={m.role} onChange={(e) => onRole(m, e.target.value)} className="h-8 rounded-md border border-input bg-transparent px-2 text-[12px] capitalize">
                      <option value="admin">admin</option>
                      <option value="user">user</option>
                    </select>
                  )}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{new Date(m.created_date).toLocaleDateString()}</td>
                <td className="px-3 py-2">{a.views}</td>
                <td className="px-3 py-2">{a.actions}</td>
                <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{a.last ? new Date(a.last).toLocaleString() : 'No activity yet'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}