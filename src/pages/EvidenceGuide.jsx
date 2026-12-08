import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import EvidenceChat from '@/components/agents/EvidenceChat';
import EvidenceSidebar from '@/components/agents/EvidenceSidebar';

const PAGE = 10;
// Only open submissions are listed in the sidebar, so the page reads just those.
const OPEN = { review_status: { $ne: 'verified' } };

export default function EvidenceGuide() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [page, openCount] = await Promise.all([
        base44.entities.EvidenceItem.filter(OPEN, { sort: '-created_date', limit: PAGE }),
        base44.entities.EvidenceItem.count(OPEN),
      ]);
      setItems(page.items || []);
      setTotal(openCount || 0);
      setCursor(page.next_cursor || null);
      setHasMore(Boolean(page.has_more));
    })()
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const loadMore = async () => {
    setLoadingMore(true);
    const page = await base44.entities.EvidenceItem.filter(OPEN, { sort: '-created_date', limit: PAGE, cursor });
    setItems((prev) => [...prev, ...(page.items || [])]);
    setCursor(page.next_cursor || null);
    setHasMore(Boolean(page.has_more));
    setLoadingMore(false);
  };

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
        <EvidenceSidebar
          items={items}
          total={total}
          loading={loading}
          hasMore={hasMore}
          loadingMore={loadingMore}
          onLoadMore={loadMore}
        />
      </div>
    </div>
  );
}