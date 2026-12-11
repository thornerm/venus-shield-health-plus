import { Link } from 'react-router-dom';
import VenusLogo from '@/components/brand/VenusLogo';
import { useAuth } from '@/lib/AuthContext';

export default function LandingFooter() {
  const { user } = useAuth();

  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-5 py-8 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <VenusLogo />
          <p className="mt-2 max-w-md text-[11px] leading-relaxed text-muted-foreground">
            Read-only, metadata-first. No PHI. Not in your production request path. Compliance documentation, not legal
            advice.
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-[11.5px] text-muted-foreground">
          <Link to="/about" className="hover:text-foreground">About</Link>
          <Link to="/contact" className="hover:text-foreground">Contact</Link>
          <Link to="/vendor-portal" className="hover:text-foreground">Vendor portal</Link>
          {user ? (
            <Link to="/dashboard" className="hover:text-foreground">Open dashboard</Link>
          ) : (
            <Link to="/login" className="hover:text-foreground">Sign in</Link>
          )}
        </div>
      </div>
    </footer>
  );
}