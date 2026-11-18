import { ExternalLink } from 'lucide-react';
import PublicShell from '@/components/PublicShell';

export default function Contact() {
  return (
    <PublicShell>
      <h1 className="font-display text-[34px] leading-tight text-foreground">Contact us</h1>
      <p className="mt-4 text-[14px] leading-relaxed text-muted-foreground">
        Questions about hospital AI governance reviews, evidence packs, or onboarding your team? Reach the Venus AI Pros
        team through our website.
      </p>
      <a
        href="https://venusaipros.com"
        target="_blank"
        rel="noreferrer"
        className="mt-6 inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-3 text-[14px] font-medium text-primary hover:bg-muted"
      >
        venusaipros.com <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </PublicShell>
  );
}