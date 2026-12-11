import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';

if (typeof document !== 'undefined' && !window.__gads_loaded) {
  window.__gads_loaded = true;
  window.dataLayer = window.dataLayer || [];
  const inIframe = (() => { try { return window.self !== window.top; } catch { return true; } })();
  // The editor embeds the app in an iframe. Relay only to a Base44-hosted parent, addressed to
  // that exact origin, and never forward payment values or internal record ids.
  const parentOrigin = () => {
    try {
      if (window.location.ancestorOrigins && window.location.ancestorOrigins.length) {
        return window.location.ancestorOrigins[0];
      }
    } catch (_e) { /* not available in this browser */ }
    try {
      return document.referrer ? new URL(document.referrer).origin : '';
    } catch (_e) { return ''; }
  };
  const trustedOrigin = (origin) => {
    try {
      const host = new URL(origin).hostname;
      return host === 'base44.com' || host.endsWith('.base44.com');
    } catch (_e) { return false; }
  };
  const withoutSensitiveFields = (param) => {
    if (!param || typeof param !== 'object') return param;
    const copy = { ...param };
    delete copy.value;
    delete copy.transaction_id;
    return copy;
  };
  const relayOrigin = inIframe ? parentOrigin() : '';
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
    if (inIframe && trustedOrigin(relayOrigin)) {
      try {
        const args = Array.prototype.slice.call(arguments);
        const cmd = args[0];
        window.parent.postMessage({
          type: 'base44_gtag_event',
          event: {
            source: 'gtag',
            timestamp: new Date().toLocaleTimeString(),
            command: cmd,
            params: args.slice(1).map(withoutSensitiveFields),
            type: cmd === 'event' ? (args[1] || 'event') : cmd,
          },
        }, relayOrigin);
      } catch (_e) { /* relay must not break gtag */ }
    }
  };
  const s = document.createElement('script');
  s.src = 'https://www.googletagmanager.com/gtag/js?id=AW-18623333163';
  s.async = true;
  document.head.appendChild(s);
  window.gtag('js', new Date());
  window.gtag('config', 'AW-18623333163', { send_page_view: false });
}
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Bot, FileText, FileCheck2, ShieldCheck, ClipboardList,
  UserCog, Library, Building2, RefreshCw, Scale, Gauge, Users, Menu, X, ShieldAlert, FileSignature, BellRing, MessageSquareText, History, Sheet, BarChart3, Link2, Radar, CalendarClock, ClipboardCheck, Megaphone,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import VenusLogo from '@/components/brand/VenusLogo';
import { isNativeApp } from '@/lib/nativeApp';
import NativeMobileHeader from '@/components/native/NativeMobileHeader';
import NativeTabBar from '@/components/native/NativeTabBar';
import NativeRouteTransition from '@/components/native/NativeRouteTransition';

const NAV = [
  {
    label: 'Workspace',
    items: [
      { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
      { to: '/intake', label: 'Deal intake', icon: FileSignature },
      { to: '/register', label: 'Agent register', icon: Bot },
      { to: '/policies', label: 'Policy library', icon: FileText },
      { to: '/policy-guide', label: 'Policy guide', icon: MessageSquareText },
      { to: '/evidence', label: 'Evidence packs', icon: FileCheck2 },
      { to: '/evidence-coverage', label: 'Evidence coverage', icon: Link2 },
      { to: '/audit-trail', label: 'Audit trail', icon: History },
      { to: '/runtime-governance', label: 'Runtime governance', icon: ShieldAlert },
      { to: '/risk-scorecard', label: 'Risk scorecard', icon: Gauge },
      { to: '/threat-map', label: 'Threat map', icon: Radar },
      { to: '/evidence-guide', label: 'Evidence guide', icon: MessageSquareText },
      { to: '/readiness-advisor', label: 'Readiness advisor', icon: MessageSquareText },
      { to: '/trust-pages', label: 'Trust pages', icon: ShieldCheck },
    ],
  },
  {
    label: 'Hospital review',
    items: [
      { to: '/questionnaires', label: 'Questionnaires', icon: ClipboardList },
      { to: '/answer-library', label: 'Answer library', icon: Library },
      { to: '/vendors', label: 'Vendors & BAAs', icon: Building2 },
    ],
  },
  {
    label: 'Program',
    items: [
      { to: '/compliance', label: 'Compliance dashboard', icon: ShieldCheck, adminOnly: true },
      { to: '/alerts', label: 'Renewal alerts', icon: BellRing },
      { to: '/calendar-sync', label: 'Calendar sync', icon: CalendarClock },
      { to: '/retainer', label: 'Retainer cycle', icon: RefreshCw },
      { to: '/regulatory', label: 'Regulatory tracker', icon: Scale },
      { to: '/regulatory-compliance', label: 'Regulatory compliance', icon: ClipboardCheck },
      { to: '/kpis', label: 'KPIs', icon: Gauge },
      { to: '/reports', label: 'Reports', icon: BarChart3 },
      { to: '/announcements', label: 'Announcements', icon: Megaphone },
      { to: '/partners', label: 'Partner console', icon: Users },
      { to: '/team', label: 'Team & access', icon: UserCog },
      { to: '/sheets-sync', label: 'Sheets tracker', icon: Sheet },
    ],
  },
];

const TITLES = {
  '/dashboard': 'Overview',
  '/intake': 'Deal intake',
  '/register': 'Agent register',
  '/policies': 'Policy library',
  '/policy-guide': 'Policy guide',
  '/evidence': 'Evidence packs',
  '/evidence-coverage': 'Evidence coverage',
  '/audit-trail': 'Audit trail',
  '/runtime-governance': 'Runtime governance',
  '/risk-scorecard': 'Risk scorecard',
  '/threat-map': 'Threat map',
  '/evidence-guide': 'Evidence guide',
  '/readiness-advisor': 'Readiness advisor',
  '/trust-pages': 'Trust pages',
  '/questionnaires': 'Questionnaires',
  '/answer-library': 'Answer library',
  '/vendors': 'Vendors & BAAs',
  '/compliance': 'Compliance dashboard',
  '/alerts': 'Renewal alerts',
  '/calendar-sync': 'Calendar sync',
  '/retainer': 'Retainer cycle',
  '/regulatory': 'Regulatory tracker',
  '/regulatory-compliance': 'Regulatory compliance',
  '/kpis': 'KPIs',
  '/reports': 'Reports',
  '/announcements': 'Announcements',
  '/partners': 'Partner console',
  '/team': 'Team & access',
  '/help': 'Help',
  '/sheets-sync': 'Sheets tracker',
};

function Wordmark() {
  return <VenusLogo onDark />;
}

function NavBody({ onNavigate }) {
  const isAdmin = useAuth().user?.role === 'admin';
  return (
    <nav className="sidebar-scroll native-scroll flex-1 space-y-7 overflow-y-auto px-4 py-6">
      {NAV.map((group) => (
        <div key={group.label}>
          <p className="px-2 pb-2 text-[10px] font-medium uppercase tracking-[0.18em] text-white/30">{group.label}</p>
          <div className="space-y-0.5">
            {group.items.filter((i) => !i.adminOnly || isAdmin).map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/dashboard'}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'group flex items-center gap-2.5 rounded-[3px] px-2 py-[7px] text-[13px] transition-colors duration-150',
                    isActive
                      ? 'bg-white/[0.09] text-white'
                      : 'text-white/55 hover:bg-white/[0.05] hover:text-white/90'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={cn('h-[15px] w-[15px]', isActive ? 'text-sidebar-primary' : 'text-white/40')} strokeWidth={1.75} />
                    <span className="tracking-[-0.01em]">{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter() {
  return (
    <div className="native-safe-bottom border-t border-white/[0.08] px-4 py-4">
      <div className="flex items-center gap-2.5 rounded-[3px] bg-white/[0.04] px-2.5 py-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-sidebar-primary/15 text-[11px] font-semibold text-sidebar-primary">
          DW
        </div>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[12px] text-white/85">Dana Whitfield</p>
          <p className="text-[10px] text-white/40">Meridian Health AI · Owner</p>
        </div>
      </div>
      <div className="mt-3 flex gap-4 px-1 text-[11px] text-white/50">
        <NavLink to="/about" className="hover:text-white">About</NavLink>
        <NavLink to="/contact" className="hover:text-white">Contact</NavLink>
        <NavLink to="/help" className="hover:text-white">Help</NavLink>
      </div>
      <p className="mt-3 px-1 text-[10px] leading-relaxed text-white/25">
        Read-only, metadata-first. No PHI. Not in your production request path.
      </p>
    </div>
  );
}

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const { user } = useAuth();
  const native = isNativeApp();
  const pageTitle = TITLES[pathname] || (pathname.startsWith('/questionnaires/') ? 'Questionnaire detail' : 'Workspace');

  useEffect(() => {
    if (typeof window === 'undefined' || !user || !user.id) return;
    const createdDate = String(user.created_date || '');
    const createdDateUtc = /(?:Z|[+-]\d{2}:?\d{2})$/.test(createdDate)
      ? createdDate
      : createdDate + 'Z';
    const createdAtMs = Date.parse(createdDateUtc);
    const isNewSignup = Number.isFinite(createdAtMs) &&
      Date.now() - createdAtMs < 24 * 60 * 60 * 1000;
    const key = '_aw_signup_fired_AW-18623333163/SK-HCPetisgdEKuGprBF_' + user.id;
    if (!isNewSignup || localStorage.getItem(key)) return;
    let tries = 0;
    const fire = () => {
      if (!window.gtag) { if (tries++ < 20) setTimeout(fire, 250); return; }
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, '1');
      window.gtag('event', 'conversion', {
        send_to: 'AW-18623333163/SK-HCPetisgdEKuGprBF',
        transaction_id: user.id,
      });
    };
    fire();
  }, [user]);

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col bg-sidebar lg:flex">
        <div className="px-5 pb-5 pt-6">
          <Wordmark />
        </div>
        <NavBody />
        <SidebarFooter />
      </aside>

      {/* Mobile top bar — native header inside the store app, unchanged on the web */}
      {native ? (
        <NativeMobileHeader pathname={pathname} title={pageTitle} onOpenMenu={() => setMobileOpen(true)} />
      ) : (
        <div className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-sidebar px-4 py-3 lg:hidden">
          <Wordmark />
          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="rounded-[3px] p-2 text-white/70 ring-1 ring-white/15"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      )}

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-sidebar/60" onClick={() => setMobileOpen(false)} />
          <div className="native-safe-top absolute inset-y-0 left-0 flex w-[268px] flex-col bg-sidebar">
            <div className="flex items-start justify-between px-5 pb-4 pt-6">
              <Wordmark />
              <button onClick={() => setMobileOpen(false)} aria-label="Close navigation" className="text-white/50">
                <X className="h-4 w-4" />
              </button>
            </div>
            <NavBody onNavigate={() => setMobileOpen(false)} />
            <SidebarFooter />
          </div>
        </div>
      )}

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-20 hidden border-b border-border bg-background/85 backdrop-blur-sm lg:block">
          <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between px-8">
            <div className="flex items-center gap-3">
              <span className="text-[13px] font-medium tracking-[-0.01em] text-foreground">
                {TITLES[pathname] || (pathname.startsWith('/questionnaires/') ? 'Questionnaire detail' : 'Workspace')}
              </span>
              <span className="text-border">/</span>
              <span className="text-[12px] text-muted-foreground">Meridian Health AI</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-[3px] bg-[hsl(var(--theme-background-background-1))] px-2 py-1 text-[11px] font-medium text-[hsl(var(--theme-foreground-text-1))] ring-1 ring-[hsl(var(--theme-ring-ring-1))]">
                Bayview Health review · open
              </span>
              <span className="rounded-[3px] px-2 py-1 text-[11px] font-medium text-muted-foreground ring-1 ring-border">
                Deal-Readiness Sprint
              </span>
            </div>
          </div>
        </header>

        <main className={cn('mx-auto w-full max-w-[1320px] px-5 py-7 sm:px-8 sm:py-9', native && 'native-shell-main')}>
          <NativeRouteTransition>
            <Outlet />
          </NativeRouteTransition>
        </main>
      </div>

      {native && <NativeTabBar />}
    </div>
  );
}