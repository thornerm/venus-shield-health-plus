import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import EvidenceChat from '@/components/agents/EvidenceChat';
import EvidenceSidebar from '@/components/agents/EvidenceSidebar';

export default function EvidenceGuide() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.entities.EvidenceItem.list()
      .then((rows) => setItems(rows))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader
        eyebrow="Vendor self-service"
        title="Evidence guide"
        description="Ask what a requirement expects, why a submission is incomplete, or which artifact is about to expire. Answers come from your own evidence records and the active questionnaire."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <EvidenceChat />
        </div>
        <EvidenceSidebar items={items} loading={loading} />
      </div>
    </div>
  );
}