import { Link } from 'react-router-dom';
import VenusLogo from '@/components/brand/VenusLogo';

// Ad landing page: no navigation, so a paid click has one place to go.
export default function LandingHeader() {
  return (
    <header className="border-b border-white/10">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
        <Link to="/" aria-label="Venus Shield + Health home">
          <VenusLogo onDark size="sm" />
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to="/signup"
            className="rounded-[3px] border border-white/25 px-3.5 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-white/10"
          >
            Create account
          </Link>
          <Link
            to="/contact"
            className="rounded-[3px] bg-gold px-3.5 py-1.5 text-[12px] font-medium text-gold-foreground hover:bg-gold/90"
          >
            Start your readiness sprint
          </Link>
        </div>
      </div>
    </header>
  );
}