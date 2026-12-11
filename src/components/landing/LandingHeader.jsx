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
        <Link
          to="/contact"
          className="rounded-[3px] bg-gold px-3.5 py-1.5 text-[12px] font-medium text-gold-foreground hover:bg-gold/90"
        >
          Start your readiness sprint
        </Link>
      </div>
    </header>
  );
}