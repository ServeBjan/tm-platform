import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { toBlob } from 'html-to-image';
import { ArrowRight, Check, Copy, CreditCard, Download, Gift, MessageSquare, ScanLine, Sparkles, Users, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Card, Pill } from '@/components/ui';
import { FitWidth } from '@/components/pass/Art';
import { ApplePoster } from '@/components/pass/Previews';
import { useSession } from '@/lib/session';
import { api } from '@/lib/api';
import { defaultDesign, normaliseDesign, type PassCtx } from '@/lib/pass';
import { cn, slugify } from '@/lib/utils';

export default function Home() {
  const { business } = useSession();
  const bid = business!.id;
  const stats = useQuery({ queryKey: ['stats', bid], queryFn: () => api.stats(bid), refetchInterval: 60_000 });
  const prog = useQuery({ queryKey: ['program', bid], queryFn: () => api.program(bid) });
  const des = useQuery({ queryKey: ['design', bid], queryFn: () => api.design(bid) });
  const s = stats.data;
  const joinUrl = `${window.location.origin}/j/${business!.slug}`;

  const ctx: PassCtx | null = prog.data ? { ...prog.data, balance: Math.max(1, Math.round(prog.data.goal * 0.6)), shop: business!.name, name: 'Alex Taylor' } : null;
  const design = useMemo(() => {
    if (!prog.data) return null;
    const fb = defaultDesign({ name: business!.name, logoUrl: business!.logo_url, primary: business!.brand.primary ?? '#1E2A78', secondary: business!.brand.secondary ?? '#FFB703', photo: business!.brand.photos?.[0] ?? null }, prog.data);
    return normaliseDesign(des.data?.published, fb);
  }, [des.data, prog.data, business]);

  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const steps = [
    { done: (s?.members ?? 0) > 0, label: 'Add the card to your own phone', to: '/app/settings' },
    { done: (s?.members ?? 0) > 1, label: 'Your first customer joins', to: null },
    { done: (s?.visits_7d ?? 0) > 0, label: 'Give your first stamp', to: '/app/scan' },
    { done: false, label: 'Send your first text', to: '/app/messages' },
  ];
  const maxDay = Math.max(1, ...(s?.days ?? []).map((d) => Number(d.joins) + Number(d.visits)));

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <div className="relative overflow-hidden rounded-[32px] bg-brand-deep p-6 text-white sm:p-8">
        <div className="bg-grid absolute inset-0 opacity-60" />
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-brand/50 blur-[80px]" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-sm font-semibold text-lime">{hello} 👋</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">{business!.name}</h1>
            <p className="mt-2 max-w-md text-white/70">{s ? (s.ready ? `${s.ready} customer${s.ready === 1 ? ' is' : 's are'} ready for a reward.` : `${s.members} member${s.members === 1 ? '' : 's'} so far — keep that QR code on the counter.`) : ' '}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/app/scan">
              <Button icon={<ScanLine className="h-4 w-4" />}>Scan a card</Button>
            </Link>
            <Link to="/app/card">
              <Button variant="light" icon={<CreditCard className="h-4 w-4" />}>
                Design card
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Members', value: s?.members, hint: s ? `+${s.joined_7d} this week` : '', icon: Users },
          { label: 'In a wallet', value: s?.in_wallet, hint: 'Apple & Google', icon: Wallet },
          { label: 'Visits this week', value: s?.visits_7d, hint: 'Stamps & points given', icon: Sparkles },
          { label: 'Rewards ready', value: s?.ready, hint: s ? `${s.rewards_30d} claimed this month` : '', icon: Gift },
        ].map((t) => (
          <Card key={t.label} className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-ink/60">{t.label}</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-soft text-brand-deep">
                <t.icon className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 text-3xl font-extrabold tabular-nums">{t.value ?? '–'}</div>
            <div className="mt-0.5 text-xs text-neutral-500">{t.hint}</div>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Last 14 days</h2>
              <div className="flex gap-3 text-xs text-neutral-500">
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand" /> Visits</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand-deep" /> New members</span>
              </div>
            </div>
            <div className="mt-5 flex h-40 items-stretch gap-1.5">
              {(s?.days ?? Array.from({ length: 14 }, (_, i) => ({ day: String(i), joins: 0, visits: 0 }))).map((d) => {
                const v = Number(d.visits);
                const j = Number(d.joins);
                return (
                  <div key={d.day} className="flex flex-1 flex-col justify-end gap-0.5" title={`${d.day}: ${v} visits, ${j} joined`}>
                    <div className="rounded-t-md bg-brand-deep" style={{ height: `${(j / maxDay) * 100}%`, minHeight: j ? 4 : 0 }} />
                    <div className={cn('rounded-md bg-brand', !v && !j && 'bg-mint')} style={{ height: `${(v / maxDay) * 100}%`, minHeight: 4 }} />
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <h2 className="font-semibold">Getting started</h2>
            <ul className="mt-4 space-y-2">
              {steps.map((st) => (
                <li key={st.label} className="flex items-center gap-3 rounded-2xl bg-mint-2 px-3 py-3">
                  <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full', st.done ? 'bg-emerald-500 text-white' : 'border-2 border-black/15')}>{st.done ? <Check className="h-4 w-4" /> : null}</span>
                  <span className={cn('flex-1 text-[15px]', st.done && 'text-neutral-400 line-through')}>{st.label}</span>
                  {!st.done && st.to ? (
                    <Link to={st.to} className="text-sm font-semibold text-brand">
                      Go <ArrowRight className="inline h-3.5 w-3.5" />
                    </Link>
                  ) : null}
                </li>
              ))}
            </ul>
          </Card>

          <Card className="overflow-hidden border-none bg-ink text-white">
            <div className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10">
                <MessageSquare className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold">Texts to your members</h2>
                  <Pill tone="brand">Coming next</Pill>
                </div>
                <p className="mt-1 text-sm text-white/65">{s ? `${s.can_text} member${s.can_text === 1 ? '' : 's'} said yes to offers by text.` : ''} Send offers and “we miss you” texts straight from here.</p>
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="bg-gradient-to-b from-mint to-white">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Your card</h2>
              <Link to="/app/card" className="text-sm font-semibold text-brand">
                Edit
              </Link>
            </div>
            <div className="mx-auto mt-4 max-w-[260px]">{design && ctx ? <FitWidth width={320}><ApplePoster design={design} ctx={ctx} /></FitWidth> : <div className="aspect-[1074/1344] animate-pulse rounded-3xl bg-black/5" />}</div>
          </Card>
          <JoinCard url={joinUrl} name={business!.name} primary={business!.brand.primary ?? '#1E2A78'} />
        </div>
      </div>
    </div>
  );
}

function JoinCard({ url, name, primary }: { url: string; name: string; primary: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const download = async () => {
    if (!ref.current) return;
    setBusy(true);
    try {
      const blob = await toBlob(ref.current, { pixelRatio: 4 });
      if (!blob) throw new Error();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${slugify(name)}-join-qr.png`;
      a.click();
    } catch {
      toast.error('Could not make the picture');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card>
      <h2 className="font-semibold">Get people joining</h2>
      <p className="text-sm text-neutral-500">Put this by your till, on receipts and on socials.</p>
      <div ref={ref} className="mt-4 rounded-3xl p-5 text-center text-white" style={{ background: primary }}>
        <div className="text-[12px] font-bold uppercase tracking-widest opacity-80">{name}</div>
        <div className="mx-auto my-3 w-fit rounded-2xl bg-white p-2.5">
          <QRCodeSVG value={url} size={128} />
        </div>
        <div className="text-xl font-extrabold">Scan to join</div>
        <div className="text-xs opacity-80">Add it to Apple or Google Wallet</div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="outline" size="sm" loading={busy} icon={<Download className="h-4 w-4" />} onClick={() => void download()}>
          Download
        </Button>
        <Button
          variant="outline"
          size="sm"
          icon={<Copy className="h-4 w-4" />}
          onClick={() => {
            void navigator.clipboard?.writeText(url);
            toast.success('Link copied');
          }}
        >
          Copy link
        </Button>
      </div>
    </Card>
  );
}
