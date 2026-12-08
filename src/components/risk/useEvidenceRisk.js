import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { addDays, isoDate } from '@/lib/format';

export default function useEvidenceRisk() {
  return useQuery({
    queryKey: ['evidence-risk'],
    queryFn: async () => {
      const item = base44.entities.EvidenceItem;
      const binding = base44.entities.AgentPolicyBinding;
      const today = isoDate();
      const [total, current, expired, missing, verified, needsRefresh, expiring, bound, gap, waived] = await Promise.all([
        item.count({}),
        item.count({ status: 'current' }),
        item.count({ status: 'expired' }),
        item.count({ status: 'missing' }),
        item.count({ review_status: 'verified' }),
        item.count({ review_status: { $in: ['needs_refresh', 'incomplete', 'rejected'] } }),
        item.count({ valid_until: { $gte: today, $lte: addDays(30) } }),
        binding.count({ status: 'bound' }),
        binding.count({ status: 'gap' }),
        binding.count({ status: 'waived' }),
      ]);
      const pct = (part, whole) => (whole ? Math.round((part * 100) / whole) : 0);
      const bindings = bound + gap + waived;
      const controls = [
        {
          id: 'evidence_current',
          label: 'Evidence items are current',
          score: pct(current, total),
          detail: `${current} of ${total} items sit inside their validity window.`,
        },
        {
          id: 'evidence_verified',
          label: 'Evidence is verified by a reviewer',
          score: pct(verified, total),
          detail: `${verified} of ${total} items carry a verification date.`,
        },
        {
          id: 'bindings_bound',
          label: 'Required policy bindings are in place',
          score: pct(bound, bindings),
          detail: `${bound} of ${bindings} agent-policy bindings are bound.`,
        },
      ];
      return {
        total, current, expired, missing, verified, needsRefresh, expiring,
        bound, gap, waived, bindings, controls,
        currentPct: pct(current, total),
        boundPct: pct(bound, bindings),
      };
    },
  });
}