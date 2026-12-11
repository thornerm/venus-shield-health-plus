import { useState } from 'react';
import { Download, Eye } from 'lucide-react';
import { accessEvidenceFile } from '@/lib/evidenceAccess';
import { useToast } from '@/components/ui/use-toast';

export default function FileAccessButtons({ item, role, source }) {
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  if (!item.file_url) return null;

  const run = async (action) => {
    setBusy(true);
    try {
      await accessEvidenceFile(item, action, { role, source });
    } catch (e) {
      toast({ title: 'Could not open file', description: e?.message || 'The access could not be logged or the file is unavailable.', variant: 'destructive' });
    }
    setBusy(false);
  };

  const cls = 'inline-flex items-center gap-1 text-[11px] text-primary hover:underline disabled:opacity-40';
  return (
    <span className="inline-flex items-center gap-3">
      <button type="button" disabled={busy} onClick={() => run('view')} className={cls}><Eye className="h-3.5 w-3.5" /> View</button>
      <button type="button" disabled={busy} onClick={() => run('download')} className={cls}><Download className="h-3.5 w-3.5" /> Download</button>
    </span>
  );
}