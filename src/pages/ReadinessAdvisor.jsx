import PageHeader from '@/components/PageHeader';
import EvidenceChat from '@/components/agents/EvidenceChat';

const PROMPTS = [
  'Is my evidence ready to submit to the hospital?',
  'Which regulations have no matching evidence?',
  'What is missing or expired in my evidence items?',
  'Suggest improvements before I submit.',
];

export default function ReadinessAdvisor() {
  return (
    <div>
      <PageHeader
        eyebrow="Vendor self-service"
        title="Readiness advisor"
        description="Review your evidence against tracked regulations. The advisor flags missing information and suggests fixes before you submit to a hospital. It cannot mark anything verified."
      />
      <div className="mx-auto max-w-3xl">
        <EvidenceChat
          agent="readiness_advisor"
          prompts={PROMPTS}
          title="Readiness advisor"
          subtitle="Reviews your evidence items against the regulatory tracker. Compliance documentation, not legal advice."
          intro="Ask whether your evidence is ready, what is missing against a regulation, or how to strengthen a submission."
          placeholder="Ask the readiness advisor…"
        />
      </div>
    </div>
  );
}