import PageHeader from '@/components/PageHeader';
import EvidenceChat from '@/components/agents/EvidenceChat';

const PROMPTS = [
  'Which policies have an unapproved current version?',
  'Show the version history of the PHI-in-prompt policy.',
  'What changed between the latest two versions of P-2?',
  'Are any policy versions missing retention dates?',
];

export default function PolicyGuide() {
  return (
    <div>
      <PageHeader
        eyebrow="Policy library"
        title="Policy guide"
        description="Ask which policy version is approved, what changed between versions, whether retention is set, and which agents are bound. The guide is read-only and answers from your stored policy versions."
      />
      <div className="mx-auto max-w-3xl">
        <EvidenceChat
          agent="policy_guide"
          prompts={PROMPTS}
          title="Policy guide"
          subtitle="Answers come from stored policy versions and bindings, never invented."
          intro="Ask about a policy version, its approval and retention status, or how to retrieve a past version."
          placeholder="Ask the policy guide…"
        />
      </div>
    </div>
  );
}