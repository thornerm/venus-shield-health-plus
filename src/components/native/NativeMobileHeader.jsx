import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Menu } from 'lucide-react';
import VenusLogo from '@/components/brand/VenusLogo';

export default function NativeMobileHeader({ pathname, title, onOpenMenu }) {
  const navigate = useNavigate();
  const isChild = pathname.split('/').filter(Boolean).length > 1;

  return (
    <header className="native-safe-top native-safe-x sticky top-0 z-30 border-b border-border bg-sidebar lg:hidden">
      <div className="flex min-h-[52px] items-center gap-2 px-3">
        {isChild ? (
          <>
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Go back"
              className="native-tap flex items-center gap-1 rounded-[3px] pr-2 text-white/80"
            >
              <ChevronLeft className="h-5 w-5" />
              <span className="text-[14px]">Back</span>
            </button>
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-white">{title}</span>
          </>
        ) : (
          <div className="flex flex-1 items-center">
            <VenusLogo onDark />
          </div>
        )}
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation"
          className="native-tap flex items-center justify-center rounded-[3px] px-2 text-white/70 ring-1 ring-white/15"
        >
          <Menu className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}