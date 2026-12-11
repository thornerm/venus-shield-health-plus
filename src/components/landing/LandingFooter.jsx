import VenusLogo from '@/components/brand/VenusLogo';

// Ad landing page: no menu at all, only the brand and the one CTA above.
export default function LandingFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-6xl px-5 py-8">
        <VenusLogo size="sm" />
        <p className="mt-3 max-w-xl text-[11px] leading-relaxed text-muted-foreground">
          Read-only, metadata-first. No PHI. Not in your production request path. Compliance documentation, not legal
          advice. © {new Date().getFullYear()} Venus AI Pros.
        </p>
      </div>
    </footer>
  );
}