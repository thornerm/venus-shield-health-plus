import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Bot, FileText, FileCheck2, ClipboardList } from 'lucide-react';
import { cn } from '@/lib/utils';

const TABS = [
  { root: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { root: '/register', label: 'Register', icon: Bot },
  { root: '/policies', label: 'Policies', icon: FileText },
  { root: '/evidence', label: 'Evidence', icon: FileCheck2 },
  { root: '/questionnaires', label: 'Questionnaires', icon: ClipboardList },
];

export default function NativeTabBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  // Each tab remembers where it was left, so switching back restores that screen.
  const lastPath = useRef({});

  const activeRoot = TABS.find((t) => (t.root === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(t.root)))?.root;

  useEffect(() => {
    if (activeRoot) lastPath.current[activeRoot] = pathname;
  }, [pathname, activeRoot]);

  return (
    <nav
      aria-label="Primary"
      className="native-tabbar native-safe-x fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-card lg:hidden"
    >
      {TABS.map(({ root, label, icon: Icon }) => {
        const active = activeRoot === root;
        return (
          <button
            key={root}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => {
              if (active) {
                lastPath.current[root] = root;
                navigate(root);
                return;
              }
              navigate(lastPath.current[root] || root);
            }}
            className={cn(
              'native-tap flex min-h-[56px] flex-col items-center justify-center gap-1 px-0.5 text-[10.5px] leading-none',
              active ? 'text-primary' : 'text-muted-foreground'
            )}
          >
            <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={active ? 2 : 1.6} />
            <span className="max-w-full truncate">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}