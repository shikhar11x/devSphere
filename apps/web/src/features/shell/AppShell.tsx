import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { useMe } from '@/features/auth/hooks';
import { NotificationBell } from '@/features/notifications/NotificationBell';
import { cn } from '@/lib/utils';
import { buildNav } from './nav';
import { MoreHorizontal, Plus, X } from 'lucide-react';
import { buttonClass } from '@/components/ui/Button';
import { UserMenu } from './UserMenu';

const sideLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
    isActive ? 'bg-elevated text-fg' : 'text-muted hover:bg-elevated/60 hover:text-fg',
  );

const TAB_KEYS = ['home', 'explore', 'notifications', 'profile'];

/** Layout route (renders <Outlet/>) or wrapper (renders children), used for the public /@handle page too. */
export function AppShell({ children }: { children?: ReactNode }) {
  const { data: user } = useMe();
  const { pathname } = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => setMoreOpen(false), [pathname]);
  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMoreOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [moreOpen]);

  if (!user) return null;
  const nav = buildNav(user.username);
  const tabs = nav.filter((n) => TAB_KEYS.includes(n.key));

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-sm text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-line bg-canvas lg:flex">
        <Link to="/app" className="flex h-14 items-center px-5" aria-label="DevSphere home">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
          {nav.map(({ key, label, icon: Icon, to, end }) => (
            <NavLink key={key} to={to} end={end} className={sideLink}>
              <Icon className="size-[18px]" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-canvas/80 px-4 backdrop-blur">
          <Link to="/app" className="lg:hidden" aria-label="DevSphere home">
            <Logo />
          </Link>
          <div className="flex-1" />
          <Link to="/app/new" className={buttonClass('primary', 'sm')}>
            <Plus className="size-4" aria-hidden /> Create
          </Link>
          <NotificationBell />
          <UserMenu />
        </header>

        <main id="main" className="mx-auto w-full max-w-5xl px-4 py-6 pb-24 lg:pb-10">
          {children ?? <Outlet />}
        </main>
      </div>

      {/* Mobile bottom tab bar */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-canvas/95 backdrop-blur lg:hidden">
        {tabs.map(({ key, label, icon: Icon, to, end }) => (
          <NavLink
            key={key}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn('flex flex-col items-center gap-1 py-2.5 text-[11px]', isActive ? 'text-primary' : 'text-muted')
            }
          >
            <Icon className="size-5" aria-hidden />
            {key === 'notifications' ? 'Alerts' : key === 'profile' ? 'Profile' : label.split(' ')[0]}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex flex-col items-center gap-1 py-2.5 text-[11px] text-muted"
        >
          <MoreHorizontal className="size-5" aria-hidden />
          More
        </button>
      </nav>

      {/* Mobile "More" sheet */}
      {moreOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="All sections">
          <button type="button" aria-label="Close" className="absolute inset-0 bg-black/60" onClick={() => setMoreOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[80dvh] overflow-y-auto rounded-t-lg border-t border-line bg-surface p-4 pb-8">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold">All sections</h2>
              <button type="button" onClick={() => setMoreOpen(false)} aria-label="Close" className="rounded-md p-1.5 text-muted hover:bg-elevated">
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <div className="space-y-0.5">
              {nav.map(({ key, label, icon: Icon, to, end }) => (
                <NavLink key={key} to={to} end={end} className={sideLink}>
                  <Icon className="size-[18px]" aria-hidden />
                  {label}
                </NavLink>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}