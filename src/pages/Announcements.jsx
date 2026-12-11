import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import AnnouncementComposer from '@/components/announcements/AnnouncementComposer';

export default function Announcements() {
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [organizationId, setOrganizationId] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    let alive = true;
    base44.functions.invoke('linkedinAnnounce', { action: 'pages' })
      .then((res) => {
        if (!alive) return;
        const list = res.data?.pages || [];
        setPages(list);
        setOrganizationId(list[0]?.id || '');
      })
      .catch((e) => {
        if (alive) setLoadError(e?.response?.data?.error || 'Could not read your LinkedIn pages.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => { alive = false; };
  }, []);

  const publish = async () => {
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const res = await base44.functions.invoke('linkedinAnnounce', {
        action: 'post',
        organization_id: organizationId,
        text: text.trim(),
      });
      setResult(res.data);
      setText('');
    } catch (e) {
      setError(e?.response?.data?.error || 'LinkedIn refused the post.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Marketing"
        title="Announcements"
        description="Publish a company announcement to your LinkedIn company page."
      />

      {loading && <p className="text-[12px] text-muted-foreground">Checking your LinkedIn pages…</p>}

      {!loading && loadError && (
        <p className="rounded-lg border border-border bg-card px-4 py-3 text-[12px] leading-relaxed text-[hsl(var(--theme-destructive-text-1))]">
          {loadError}
        </p>
      )}

      {!loading && !loadError && !pages.length && (
        <p className="rounded-lg border border-border bg-card px-4 py-3 text-[12px] leading-relaxed text-muted-foreground">
          The connected LinkedIn account does not administer a company page. Get admin rights on the page, reconnect LinkedIn,
          then try again.
        </p>
      )}

      {!loading && !loadError && pages.length > 0 && (
        <>
          {pages.length === 1 && (
            <p className="mb-3 text-[11.5px] text-muted-foreground">
              Posting to <span className="text-foreground">{pages[0].name}</span>
            </p>
          )}
          <AnnouncementComposer
            pages={pages}
            organizationId={organizationId}
            onOrganizationChange={setOrganizationId}
            text={text}
            onTextChange={setText}
            onPublish={publish}
            busy={busy}
            result={result}
            error={error}
          />
        </>
      )}
    </div>
  );
}