import { Link } from 'react-router-dom';
import VenusLogo from '@/components/brand/VenusLogo';

// Ad landing page: no navigation, only the brand, the create-account path and the one primary CTA.
export default function LandingHeader() {
  return (
    <header className="border-b border-white/10">
      <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-5 py-3 sm:h-14 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:py-0">
        <Link to="/" aria-label="Venus Shield + Health home" className="self-start">
          <VenusLogo onDark size="sm" />
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to="/signup"
            className="flex-1 whitespace-nowrap rounded-[3px] border border-white/40 bg-white/10 px-3.5 py-2 text-center text-[12px] font-semibold text-white transition-colors hover:bg-white/20 sm:flex-none sm:py-1.5 sm:font-medium"
          >
            Create account
          </Link>
          <Link
            to="/contact"
            className="flex-1 whitespace-nowrap rounded-[3px] bg-gold px-3.5 py-2 text-center text-[12px] font-semibold text-gold-foreground hover:bg-gold/90 sm:flex-none sm:py-1.5 sm:font-medium"
          >
            Start your readiness sprint
          </Link>
        </div>
      </div>
    </header>
  );
}