import PageHeader from '@/components/PageHeader';
import HandbookSection from '@/components/help/HandbookSection';
import { HANDBOOK } from '@/lib/handbookContent';

export default function Help() {
  return (
    <div>
      <PageHeader
        eyebrow="Help"
        title="DevOps technical handbook"
        description="Architecture and governance flow of Venus Shield: the engine, request flows, credentials, approvals and data model."
      />
      <div className="space-y-4">
        {HANDBOOK.map((s) => <HandbookSection key={s.title} s={s} />)}
      </div>
    </div>
  );
}