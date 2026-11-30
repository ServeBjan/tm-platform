/** The public front page — Text Management's look: mint, bright green, dark green panels, pill buttons. */
import { useMemo, useState, type ReactNode } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bell,
  Check,
  Coffee,
  Dumbbell,
  Gift,
  MessageSquare,
  Pizza,
  QrCode,
  ScanLine,
  Scissors,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Store,
  Wallet,
  Wand2,
} from 'lucide-react';
import { Button, Logo, TmMark } from '@/components/ui';
import { ApplePoster, GooglePass, Phone } from '@/components/pass/Previews';
import { useSession } from '@/lib/session';
import { defaultDesign, type CardDesign, type PassCtx } from '@/lib/pass';
import { cn } from '@/lib/utils';

function demo(name: string, primary: string, secondary: string, reward: string, look: string, icon: string, balance = 5): { design: CardDesign; ctx: PassCtx } {
  const p = { type: 'stamps' as const, goal: 8, reward };
  const design = defaultDesign({ name, logoUrl: null, primary, secondary, photo: null }, p, look);
  design.art.elements = design.art.elements.map((e) => (e.kind === 'progress' ? { ...e, icon: icon as typeof e.icon } : e));
  return { design, ctx: { ...p, balance, shop: name, name: 'Alex' } };
}

function Section({ id, className, children }: { id?: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} className={cn('px-5 sm:px-8', className)}>
      <div className="mx-auto max-w-6xl">{children}</div>
    </section>
  );
}

function Pill({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return <span className={cn('inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-bold', dark ? 'bg-white/10 text-lime' : 'bg-white text-brand-deep shadow-soft')}>{children}</span>;
}

const TABS = [
  { id: 'wallet', label: 'Wallet cards', icon: Wallet },
  { id: 'scan', label: 'Scan & reward', icon: ScanLine },
  { id: 'texts', label: 'Texts & RCS', icon: MessageSquare },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
] as const;

export default function Landing() {
  const { session, business } = useSession();
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('wallet');
  const hero = useMemo(() => demo('Bean There', '#2F5D34', '#F2B84B', 'Free coffee', 'bold', 'coffee'), []);
  const slice = useMemo(() => demo('Slice House', '#B4232A', '#FDE68A', 'Free pizza', 'number', 'pizza', 6), []);
  const glow = useMemo(() => demo('Glow Studio', '#6D28D9', '#F9A8D4', '£10 off', 'clean', 'heart', 3), []);
  if (session && business) return <Navigate to="/app" replace />;

  return (
    <div className="min-h-[100dvh] bg-white text-ink">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-brand-deep/[0.06] bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-5 sm:px-8">
          <Logo />
          <nav className="hidden items-center gap-8 text-[15px] font-semibold text-ink/80 md:flex">
            <a href="#features" className="hover:text-brand-deep">Features</a>
            <a href="#how" className="hover:text-brand-deep">How it works</a>
            <a href="#ios27" className="hover:text-brand-deep">iOS 27</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login" className="hidden px-3 text-[15px] font-semibold text-ink/80 hover:text-brand-deep sm:block">
              Log in
            </Link>
            <Link to="/start">
              <Button size="sm" className="h-10 px-5">
                Get started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <Section className="relative overflow-hidden bg-gradient-to-b from-mint to-white pb-20 pt-12 lg:pb-28 lg:pt-20">
        <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_1fr]">
          <div className="animate-rise">
            <Pill>
              <Sparkles className="h-4 w-4 text-brand" /> New · Built for iOS 27
            </Pill>
            <h1 className="mt-6 text-[44px] font-extrabold leading-[1.04] tracking-[-0.03em] sm:text-6xl lg:text-[68px]">
              Loyalty cards that live in your customers’ <span className="text-brand">wallet</span>.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/70">
              Paste your website and we’ll build a beautiful Apple Wallet and Google Wallet loyalty card in two minutes. Customers scan, tap and they’re in — then reach them with texts and RCS that actually get read.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/start">
                <Button size="lg" className="w-full sm:w-auto" icon={<Wand2 className="h-5 w-5" />}>
                  Build my card — free
                </Button>
              </Link>
              <a href="#how">
                <Button size="lg" variant="dark" className="w-full sm:w-auto">
                  See how it works
                </Button>
              </a>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-ink/70">
              {['No app to download', 'iPhone & Android', 'Live in minutes'].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand text-white">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  {t}
                </span>
              ))}
            </div>
          </div>

          <div className="relative mx-auto h-[560px] w-full max-w-[520px]">
            <div className="absolute inset-x-6 top-10 bottom-6 rounded-[48px] bg-brand-deep" />
            <div className="bg-grid absolute inset-x-6 top-10 bottom-6 rounded-[48px] opacity-60" />
            <div className="absolute left-1/2 top-0 -translate-x-[72%] rotate-[-6deg] scale-[0.78] origin-top">
              <div className="animate-rise">
                <Phone kind="apple">
                  <ApplePoster design={hero.design} ctx={hero.ctx} />
                </Phone>
              </div>
            </div>
            <div className="absolute left-1/2 top-16 -translate-x-[12%] rotate-[5deg] scale-[0.72] origin-top">
              <div className="animate-rise [animation-delay:150ms]">
                <Phone kind="google">
                  <GooglePass design={slice.design} ctx={slice.ctx} />
                </Phone>
              </div>
            </div>
            <div className="absolute -left-2 top-24 animate-rise rounded-2xl bg-white/95 p-3 pr-4 shadow-soft backdrop-blur [animation-delay:400ms] sm:-left-6">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2F5D34] text-white">
                  <Coffee className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-[13px] font-bold">Bean There</div>
                  <div className="text-xs text-ink/60">You now have 6 stamps ☕</div>
                </div>
              </div>
            </div>
            <div className="absolute -right-1 bottom-16 animate-rise rounded-2xl bg-white/95 p-3 pr-4 shadow-soft [animation-delay:600ms] sm:-right-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white">
                  <Gift className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-[13px] font-bold">Reward ready 🎉</div>
                  <div className="text-xs text-ink/60">Free pizza at Slice House</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* Features with tabs, TM-style */}
      <Section id="features" className="bg-mint py-20 lg:py-28">
        <div className="text-center">
          <h2 className="text-4xl font-extrabold tracking-[-0.02em] sm:text-5xl">Everything you need to bring customers back</h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-ink/70">One simple place for your loyalty card, your customers and your messages — set up in minutes, no training needed.</p>
        </div>
        <div className="no-scrollbar -mx-5 mt-10 flex gap-3 overflow-x-auto px-5 sm:mx-0 sm:justify-center sm:px-0">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                'inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-3.5 text-[15px] font-bold transition',
                tab === t.id ? 'bg-brand-deep text-white shadow-soft' : 'bg-white text-brand-deep hover:bg-white/70',
              )}
            >
              <t.icon className="h-4 w-4" /> {t.label}
            </button>
          ))}
        </div>
        <div className="mt-6 overflow-hidden rounded-[36px] bg-brand-deep text-white">
          <div className="grid items-center gap-10 p-8 sm:p-12 lg:grid-cols-2 lg:p-16">
            <div className="order-2 lg:order-1">
              {tab === 'wallet' ? (
                <FeatureCopy
                  icon={<Wallet className="h-7 w-7" />}
                  title="Wallet loyalty cards"
                  body="A card in Apple Wallet and Google Wallet with your logo, colours and photos. Stamps and points update live, and messages land on the lock screen — free."
                  points={['Designed for you from your website', 'Full-picture cards on iOS 27', 'No app for customers to download']}
                />
              ) : tab === 'scan' ? (
                <FeatureCopy
                  icon={<ScanLine className="h-7 w-7" />}
                  title="Scan & reward"
                  body="Staff scan the customer’s card with any phone or tablet and tap once to add a stamp or give a reward. Their card updates straight away."
                  points={['Works on the phone in your pocket', 'Find customers by mobile number too', 'Rewards unlock automatically']}
                />
              ) : tab === 'texts' ? (
                <FeatureCopy
                  icon={<MessageSquare className="h-7 w-7" />}
                  title="Texts & RCS"
                  body="Send offers by SMS and rich RCS messages through Text Management’s own network — to members who said yes, with opt-outs handled for you."
                  points={['Campaigns, birthdays and “we miss you”', 'Delivery reports you can trust', 'Pay as you go from your credit']}
                />
              ) : (
                <FeatureCopy
                  icon={<BarChart3 className="h-7 w-7" />}
                  title="Insights"
                  body="See who’s joined, who’s coming back and who’s ready for a reward — at a glance, every day."
                  points={['Members, visits and rewards', 'Who’s close to their next reward', 'Every store, side by side']}
                />
              )}
            </div>
            <div className="order-1 flex justify-center lg:order-2">
              {tab === 'wallet' ? (
                <div className="w-[300px] rotate-[3deg]">
                  <ApplePoster design={glow.design} ctx={glow.ctx} />
                </div>
              ) : tab === 'scan' ? (
                <div className="w-full max-w-[340px] rounded-[28px] bg-white p-5 text-ink shadow-2xl">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-lg font-extrabold text-brand-deep">S</div>
                    <div>
                      <div className="text-lg font-extrabold">Sam Taylor</div>
                      <div className="text-sm text-ink/60">7 of 8 stamps</div>
                    </div>
                  </div>
                  <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-mint">
                    <div className="h-full w-[87%] rounded-full bg-brand" />
                  </div>
                  <div className="mt-5 flex h-14 items-center justify-center gap-2 rounded-full bg-brand text-lg font-bold text-white">+ Add 1 stamp</div>
                  <div className="mt-3 flex h-14 items-center justify-center gap-2 rounded-full border border-brand-deep/15 text-[15px] font-bold text-ink/50">1 more for Free coffee</div>
                </div>
              ) : tab === 'texts' ? (
                <div className="w-full max-w-[340px] space-y-3">
                  {[
                    ['Bean There', 'Hi Alex 👋 Double stamps all weekend — show your card at the till. Reply STOP to opt out'],
                    ['Bean There', 'Your free coffee is waiting ☕ Pop in this week to claim it!'],
                  ].map(([f, t], i) => (
                    <div key={i} className={cn('rounded-3xl bg-white p-4 text-ink shadow-2xl', i === 1 && 'ml-8')}>
                      <div className="text-xs font-bold text-brand-deep">{f}</div>
                      <div className="mt-1 text-[15px] leading-snug">{t}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid w-full max-w-[380px] grid-cols-2 gap-3">
                  {[
                    ['Members', '1,284'],
                    ['In a wallet', '1,032'],
                    ['Visits this week', '412'],
                    ['Rewards ready', '38'],
                  ].map(([l, v]) => (
                    <div key={l} className="rounded-3xl bg-white p-5 text-ink shadow-2xl">
                      <div className="text-xs font-semibold text-ink/60">{l}</div>
                      <div className="mt-1 text-3xl font-extrabold">{v}</div>
                    </div>
                  ))}
                  <p className="col-span-2 text-center text-xs text-white/50">Example figures</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </Section>

      {/* How it works */}
      <Section id="how" className="py-20 lg:py-28">
        <div className="text-center">
          <h2 className="text-4xl font-extrabold tracking-[-0.02em] sm:text-5xl">Live in three steps</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-ink/70">No setup call, no designer, no app. Just you, two minutes and a cup of tea.</p>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            [Wand2, 'Paste your website', 'We pull in your name, logo, colours and best photos, and build your card while you watch.'],
            [Sparkles, 'Make it yours', 'Pick stamps or points, choose your reward and a look. Change any detail you like.'],
            [QrCode, 'Put it on the counter', 'Print your QR code. Customers scan, tap Add to Wallet, and they’re members.'],
          ].map(([I, t, d], i) => {
            const Icon = I as typeof Wand2;
            return (
              <div key={String(t)} className="relative rounded-[32px] bg-mint p-8">
                <span className="absolute right-7 top-6 text-6xl font-extrabold text-brand-deep/10">{i + 1}</span>
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-white shadow-glow">
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="mt-6 text-xl font-extrabold">{String(t)}</h3>
                <p className="mt-2 text-ink/70">{String(d)}</p>
              </div>
            );
          })}
        </div>
      </Section>

      {/* iOS 27 */}
      <Section id="ios27" className="pb-20 lg:pb-28">
        <div className="relative overflow-hidden rounded-[40px] bg-ink px-8 py-12 text-white sm:px-12 lg:px-16 lg:py-16">
          <div className="bg-grid absolute inset-0 opacity-70" />
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand/30 blur-[90px]" />
          <div className="relative grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <Pill dark>
                <Smartphone className="h-4 w-4" /> Ready for iOS 27
              </Pill>
              <h2 className="mt-5 text-4xl font-extrabold tracking-[-0.02em] sm:text-5xl">The new full-picture wallet cards. Already here.</h2>
              <p className="mt-4 max-w-lg text-lg text-white/70">iOS 27 turns loyalty cards into full-picture posters with buttons right underneath. Your card uses every bit of it — and older iPhones and Android get a perfect version too.</p>
              <ul className="mt-8 space-y-3">
                {['Design the whole card, edge to edge', 'Buttons under the card for rewards and offers', 'Every customer sees their own stamps fill up'].map((t) => (
                  <li key={t} className="flex items-center gap-3 text-[16px] font-semibold">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand">
                      <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex justify-center gap-4">
              <div className="w-[250px] -rotate-3">
                <ApplePoster design={hero.design} ctx={{ ...hero.ctx, balance: 7 }} />
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* Sectors */}
      <Section className="bg-mint py-20 lg:py-28">
        <div className="text-center">
          <h2 className="text-4xl font-extrabold tracking-[-0.02em] sm:text-5xl">Made for every high street</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-ink/70">From the corner café to a 300-store franchise.</p>
        </div>
        <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {[
            [Coffee, 'Cafés'],
            [Pizza, 'Takeaways'],
            [Scissors, 'Salons & barbers'],
            [Dumbbell, 'Gyms'],
            [ShoppingBag, 'Retail'],
            [Store, 'Franchises'],
          ].map(([I, t]) => {
            const Icon = I as typeof Coffee;
            return (
              <div key={String(t)} className="flex flex-col items-center gap-3 rounded-[28px] bg-white px-4 py-7 text-center shadow-soft">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand-deep">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="font-bold">{String(t)}</span>
              </div>
            );
          })}
        </div>
      </Section>

      {/* CTA */}
      <Section className="py-20 lg:py-28">
        <div className="relative overflow-hidden rounded-[40px] bg-brand px-8 py-14 text-center text-white sm:px-16">
          <div className="bg-grid absolute inset-0 opacity-60" />
          <div className="relative">
            <Bell className="mx-auto h-10 w-10" />
            <h2 className="mx-auto mt-5 max-w-2xl text-4xl font-extrabold tracking-[-0.02em] sm:text-5xl">Get your brand onto your customers’ lock screens.</h2>
            <p className="mx-auto mt-4 max-w-lg text-lg text-white/85">Build your card free in two minutes. No card details, no contract.</p>
            <Link to="/start">
              <Button size="lg" variant="dark" className="mt-8">
                Build my card — free <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>
      </Section>

      {/* Footer */}
      <footer className="border-t border-brand-deep/[0.08] bg-white px-5 py-10 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <TmMark className="h-8 w-9" />
            <div className="text-sm text-ink/60">
              A <span className="font-bold text-brand-deep">Text Management</span> product · © {new Date().getFullYear()}
            </div>
          </div>
          <div className="flex gap-6 text-sm font-semibold text-ink/70">
            <Link to="/login" className="hover:text-brand-deep">
              Log in
            </Link>
            <Link to="/start" className="hover:text-brand-deep">
              Get started
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCopy({ icon, title, body, points }: { icon: ReactNode; title: string; body: string; points: string[] }) {
  return (
    <div className="animate-rise">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-lime">{icon}</span>
      <h3 className="mt-6 text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">{title}</h3>
      <p className="mt-4 text-lg leading-relaxed text-white/80">{body}</p>
      <ul className="mt-6 space-y-2.5">
        {points.map((p) => (
          <li key={p} className="flex items-center gap-3 font-semibold">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand">
              <Check className="h-3.5 w-3.5" strokeWidth={3} />
            </span>
            {p}
          </li>
        ))}
      </ul>
      <Link to="/start">
        <Button variant="light" className="mt-8">
          Get started <ArrowRight className="h-4 w-4" />
        </Button>
      </Link>
    </div>
  );
}
