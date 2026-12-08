import { daysUntil } from '@/lib/format';

// Every deadline the schedule should carry, derived from records already stored:
// evidence validity dates and open threat-remediation tasks.
export function buildCalendarDeadlines({ evidence = [], tasks = [] }) {
  const items = [];

  evidence.forEach((item) => {
    if (!item.valid_until) return;
    const days = daysUntil(item.valid_until);
    const flagged =
      item.review_status === 'needs_refresh' || item.review_status === 'rejected' || item.status === 'expired';
    items.push({
      key: `evidence-${item.id}`,
      kind: 'evidence',
      title: `Evidence review · ${item.title}`,
      date: item.valid_until,
      days,
      owner: item.verification_owner || item.vendor_name || item.agent_name || 'Unassigned',
      detail: flagged
        ? 'Flagged for refresh before it is cited again.'
        : 'Validity date recorded on the evidence item.',
      priority: days < 0 || flagged ? 'high' : days <= 14 ? 'medium' : 'low',
      to: '/evidence-coverage',
    });
  });

  tasks.forEach((task) => {
    if (task.status === 'done' || !task.due_date) return;
    const days = daysUntil(task.due_date);
    items.push({
      key: `task-${task.id}`,
      kind: 'remediation',
      title: task.title,
      date: task.due_date,
      days,
      owner: task.assignee_name || 'Unassigned',
      detail: task.agent_name
        ? `Threat remediation for ${task.agent_name}${task.policy_code ? ` · ${task.policy_code}` : ''}.`
        : task.description || 'Threat remediation task.',
      priority: days < 0 || task.priority === 'high' ? 'high' : task.priority === 'low' ? 'low' : 'medium',
      to: '/alerts',
    });
  });

  return items.sort((a, b) => new Date(a.date) - new Date(b.date));
}

export function summarizeDeadlines(items = []) {
  return {
    total: items.length,
    evidence: items.filter((item) => item.kind === 'evidence').length,
    remediation: items.filter((item) => item.kind === 'remediation').length,
    overdue: items.filter((item) => item.days < 0).length,
    next7: items.filter((item) => item.days >= 0 && item.days <= 7).length,
  };
}