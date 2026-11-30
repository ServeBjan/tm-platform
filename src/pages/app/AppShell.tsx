import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { CreditCard, Home, MessageSquare, ScanLine, Settings, Users } from 'lucide-react';
import { Logo } from '@/components/ui';
import { useSession } from '@/lib/session';
import { cn } from '@/lib/utils';

const NAV = [
  { to: '/app', label: 'Home', icon: Home, end: true },
  { to: '/app/card', label: 'Card', icon: CreditCard },
  { to: '/app/scan', label: 'Scan', icon: ScanLine },
  { to: '/app/customers', label: 'Customers', icon: Users },
  { to: '/app/messages', label: 'Texts', icon: MessageSquare },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];
const MOBILE = ['/app', '/app/card', '/app/scan', '/app/customers', '/app/messages'];

export default function AppShell() {
  const { business, businesses, pick } = useSession();
  const loc = useLocation();
  return (
    <div className="min-h-[100dvh] lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-[100dvh] flex-col border-r border-brand-deep/[0.07] bg-white px-4 py-5 lg:flex">
        <Logo className="px-1" />
        <div className="mt-6 rounded-2xl bg-mint-2 p-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white ring-1 ring-black/5">
              {business?.logo_url ? <img src={business.logo_url} alt="" className="max-h-full max-w-full object-contain p-1" /> : <span className="text-sm font-bold">{business?.name.charAt(0)}</span>}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">{business?.name}</div>
              {businesses.length > 1 ? (
                <select value={business?.id} onChange={(e) => pick(e.target.value)} className="w-full truncate bg-transparent text-xs text-neutral-500 outline-none">
                  {businesses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="text-xs capitalize text-neutral-500">{business?.role}</div>
              )}
            </div>
          </div>
        </div>
        <nav className="mt-5 space-y-1">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition', isActive ? 'bg-brand-deep text-white shadow-soft' : 'text-ink/70 hover:bg-mint hover:text-brand-deep')}>
              <n.icon className="h-[18px] w-[18px]" />
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl bg-gradient-to-br from-brand-deep to-brand p-4 text-white">
          <div className="text-sm font-semibold">Your join link</div>
          <div className="mt-1 break-all text-xs opacity-85">{window.location.host}/j/{business?.slug}</div>
        </div>
      </aside>

      <div className="min-w-0 pb-24 lg:pb-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-black/[0.06] bg-white/90 px-4 backdrop-blur lg:hidden">
          <Logo />
          <div className="flex min-w-0 items-center gap-2">
            <span className="hidden max-w-[40vw] truncate text-sm font-semibold text-ink/60 min-[430px]:block">{business?.name}</span>
            <Link to="/app/settings" aria-label="Settings" className={cn('flex h-9 w-9 items-center justify-center rounded-full', loc.pathname.startsWith('/app/settings') ? 'bg-brand-deep text-white' : 'bg-mint text-brand-deep')}>
              <Settings className="h-[18px] w-[18px]" />
            </Link>
          </div>
        </header>
        <Outlet />
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-black/[0.06] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {NAV.filter((n) => MOBILE.includes(n.to)).map((n) => {
          const active = n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to);
          if (n.to === '/app/scan') {
            return (
              <NavLink key={n.to} to={n.to} className="flex flex-col items-center justify-center">
                <span className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-glow ring-4 ring-white">
                  <n.icon className="h-6 w-6" />
                </span>
                <span className="mt-0.5 text-[10px] font-bold text-brand-deep">Scan</span>
              </NavLink>
            );
          }
          return (
            <NavLink key={n.to} to={n.to} end={n.end} className={cn('flex flex-col items-center gap-0.5 py-2 text-[10px] font-bold', active ? 'text-brand-deep' : 'text-ink/40')}>
              <n.icon className="h-5 w-5" />
              {n.label}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
