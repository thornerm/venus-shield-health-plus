import { Link } from 'react-router-dom';
import VenusLogo from '@/components/brand/VenusLogo';
import { Button } from '@/components/ui/button';

const CTA_LABEL = 'Book an evidence review';

export default function PublicShell({ children }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-sidebar">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-4 px-5">
          <Link to="/"><VenusLogo onDark /></Link>
          <div className="flex items-center gap-5">
            <nav className="flex gap-5 text-[13px] text-white/70">
              <Link to="/about" className="hover:text-white">About</Link>
              <Link to="/contact" className="hover:text-white">Contact</Link>
            </nav>
            <Button asChild size="sm" className="rounded-[3px] bg-gold text-[12px] font-medium text-gold-foreground hover:bg-gold/90">
              <Link to="/contact">{CTA_LABEL}</Link>
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-12">{children}</main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-3xl justify-center px-5 py-8">
          <Button asChild size="sm" className="rounded-[3px] text-[12.5px] font-medium">
            <Link to="/contact">{CTA_LABEL}</Link>
          </Button>
        </div>
      </footer>
    </div>
  );
}