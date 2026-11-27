import { useMemo } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowRight, Bell, MessageSquare, ScanLine, Smartphone, Sparkles, Wallet } from 'lucide-react';
import { Button, Logo } from '@/components/ui';
import { ApplePoster } from '@/components/pass/Previews';
import { useSession } from '@/lib/session';
import { defaultDesign, type PassCtx } from '@/lib/pass';

const DEMO = [
  { name: 'Bean There', primary: '#3B2416', secondary: '#E9B872', reward: 'Free coffee', look: 'bold', icon: 'coffee' },
  { name: 'Slice House', primary: '#B91C1C', secondary: '#FDE68A', reward: 'Free pizza', look: 'number', icon: 'pizza' },
  { name: 'Glow Studio', primary: '#7C3AED', secondary: '#F9A8D4', reward: '£10 off', look: 'clean', icon: 'heart' },
];

export default function Landing() {
  const { session, business } = useSession();
  const cards = useMemo(
    () =>
      DEMO.map((d) => {
        const p = { type: 'stamps' as const, goal: 8, reward: d.reward };
        const design = defaultDesign({ name: d.name, logoUrl: null, primary: d.primary, secondary: d.secondary, photo: null }, p, d.look);
        design.art.elements = design.art.elements.map((e) => (e.kind === 'progress' ? { ...e, icon: d.icon as typeof e.icon } : e));
        const ctx: PassCtx = { ...p, balance: 5, shop: d.name, name: 'Alex' };
        return { design, ctx };
      }),
    [],
  );
  if (session && business) return <Navigate to="/app" replace />;

  return (
    <div className="relative min-h-[100dvh] overflow-hidden bg-ink text-white">
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" />
      <div className="pointer-events-none absolute -left-40 top-0 h-[600px] w-[600px] rounded-full bg-brand/40 blur-[140px]" />
      <div className="pointer-events-none absolute -right-40 bottom-0 h-[500px] w-[500px] rounded-full bg-lime/15 blur-[140px]" />
      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <header className="flex h-20 items-center justify-between">
          <Logo dark />
          <div className="flex items-center gap-2">
            <Link to="/login" className="px-3 text-sm font-semibold text-white/70 hover:text-white">
              Log in
            </Link>
            <Link to="/start">
              <Button size="sm">Get started</Button>
            </Link>
          </div>
        </header>

        <section className="grid items-center gap-12 pb-20 pt-8 lg:grid-cols-[1.1fr_1fr] lg:pt-16">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-lime">
              <Sparkles className="h-3.5 w-3.5" /> Ready for iOS 27
            </p>
            <h1 className="font-display text-5xl font-bold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
              Loyalty cards that live in their <span className="text-lime">wallet</span>.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-white/65">
              Paste your website and get a beautiful Apple Wallet and Google Wallet loyalty card in two minutes. Customers scan, tap, done — no app, no plastic. Then text them offers that actually get read.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/start">
                <Button size="lg" className="w-full sm:w-auto">
                  Build my card — free <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
            </div>
            <div className="mt-10 grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                [Wallet, 'Apple & Google Wallet'],
                [ScanLine, 'Scan with any phone'],
                [Bell, 'Lock-screen updates'],
                [MessageSquare, 'Texts & offers'],
              ].map(([I, t]) => {
                const Icon = I as typeof Wallet;
                return (
                  <div key={String(t)} className="rounded-2xl bg-white/[0.05] p-3 text-sm text-white/70 ring-1 ring-white/[0.06]">
                    <Icon className="mb-2 h-5 w-5 text-lime" />
                    {String(t)}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="relative mx-auto h-[520px] w-full max-w-[460px]">
            {cards.map((c, i) => (
              <div
                key={i}
                className="absolute left-1/2 top-1/2 origin-center"
                style={{
                  transform: `translate(-50%, -50%) translateX(${(i - 1) * 120}px) rotate(${(i - 1) * 8}deg) scale(${i === 1 ? 0.92 : 0.76})`,
                  zIndex: i === 1 ? 3 : 1,
                }}
              >
                <div className="animate-rise" style={{ animationDelay: `${i * 120}ms` }}>
                  <ApplePoster design={c.design} ctx={c.ctx} />
                </div>
              </div>
            ))}
            <div className="absolute -bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white/80 backdrop-blur">
              <Smartphone className="h-4 w-4" /> No app to download
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
