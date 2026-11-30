/**
 * Texts: SMS, RCS and wallet-alert campaigns plus automatic messages.
 * Demo for now — campaigns are kept in this browser until TM's SMS/RCS route is connected.
 */
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bell, CalendarClock, CheckCircle2, Clock, MessageSquare, Plus, Smartphone, Trash2, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Card, Pill, Segmented, Textarea } from '@/components/ui';
import { Composer, type Brandish } from '@/components/texts/Composer';
import { TextPreview } from '@/components/texts/Previews';
import { useSession } from '@/lib/session';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { AUDIENCES, AUTOMATION_INFO, TEMPLATES, TOKENS, fillText, store, type Audience, type Automation, type Campaign, type Channel } from '@/lib/texts';

const CH: Record<Channel, { label: string; icon: typeof MessageSquare }> = {
  sms: { label: 'SMS', icon: MessageSquare },
  rcs: { label: 'RCS', icon: Smartphone },
  wallet: { label: 'Wallet', icon: Wallet },
};

const when = (c: Campaign) =>
  new Date(c.at ?? c.created_at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function Messages() {
  const { business } = useSession();
  const b = business!;
  const [tab, setTab] = useState<'campaigns' | 'auto'>('campaigns');
  const [composing, setComposing] = useState<null | Partial<Campaign>>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>(() => store.campaigns(b.id));
  const [autos, setAutos] = useState<Automation[]>(() => store.automations(b.id));
  const [justSent, setJustSent] = useState<Campaign | null>(null);

  const prog = useQuery({ queryKey: ['program', b.id], queryFn: () => api.program(b.id) });
  const people = useQuery({ queryKey: ['customers', b.id, ''], queryFn: () => api.customers(b.id, '') });

  const goal = prog.data?.goal ?? 8;
  const brand: Brandish = {
    shop: b.name,
    logo: b.logo_url,
    colour: b.brand.primary ?? '#34722C',
    photo: b.brand.photos?.[0] ?? null,
    reward: prog.data?.reward ?? 'free treat',
    link: `${window.location.origin}/j/${b.slug}`,
  };

  const counts = useMemo(() => {
    const rows = people.data ?? [];
    const now = Date.now();
    const match = (r: (typeof rows)[number], a: Audience) =>
      a === 'everyone' ||
      (a === 'ready' && r.balance >= goal) ||
      (a === 'close' && r.balance < goal && r.balance >= goal - 2) ||
      (a === 'lapsed' && (!r.last_visit_at || now - new Date(r.last_visit_at).getTime() > 30 * 86400000)) ||
      (a === 'new' && now - new Date(r.created_at).getTime() < 7 * 86400000);
    const textable = rows.filter((r) => r.customers.marketing_consent && r.customers.phone);
    const wallet = rows.filter((r) => r.apple_added_at || r.google_saved_at);
    const per = (list: typeof rows) => Object.fromEntries(AUDIENCES.map((a) => [a.id, list.filter((r) => match(r, a.id)).length])) as Record<Audience, number>;
    const t = per(textable);
    return { sms: t, rcs: t, wallet: per(wallet) } as Record<Channel, Record<Audience, number>>;
  }, [people.data, goal]);

  const saveAutos = (next: Automation[]) => {
    setAutos(next);
    store.saveAutomations(b.id, next);
  };

  if (composing) {
    return (
      <Composer
        brand={brand}
        counts={counts}
        start={composing}
        onCancel={() => setComposing(null)}
        onDone={(c) => {
          const next = [c, ...campaigns];
          setCampaigns(next);
          store.saveCampaigns(b.id, next);
          setComposing(null);
          setTab('campaigns');
          setJustSent(c);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  const reach = [
    { n: counts.sms.everyone, label: 'can get texts', icon: MessageSquare },
    { n: counts.wallet.everyone, label: 'have your card in a wallet', icon: Bell },
    { n: counts.sms.lapsed, label: 'not seen in 30 days', icon: Clock },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <div className="relative overflow-hidden rounded-[32px] bg-brand-deep p-6 text-white sm:p-8">
        <div className="bg-grid absolute inset-0 opacity-60" />
        <div className="absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-brand/50 blur-[80px]" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-lg">
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">Texts</h1>
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-lime">SMS · RCS · Wallet</span>
            </div>
            <p className="mt-2 text-white/70">Bring people back with a text, a rich RCS message or an alert straight on their wallet card.</p>
          </div>
          <Button variant="light" icon={<Plus className="h-4 w-4" />} onClick={() => setComposing({})}>
            New campaign
          </Button>
        </div>
        <div className="relative mt-6 grid grid-cols-3 gap-2 sm:gap-3">
          {reach.map((r) => (
            <div key={r.label} className="rounded-2xl bg-white/10 p-3 backdrop-blur sm:p-4">
              <r.icon className="h-4 w-4 text-lime" />
              <div className="mt-2 text-2xl font-extrabold tabular-nums sm:text-3xl">{people.isLoading ? '–' : r.n}</div>
              <div className="text-[11px] leading-tight text-white/65 sm:text-xs">{r.label}</div>
            </div>
          ))}
        </div>
      </div>

      {justSent ? (
        <div className="flex animate-rise items-start gap-3 rounded-[24px] border border-brand/30 bg-mint-2 p-4 sm:items-center sm:p-5">
          <CheckCircle2 className="h-6 w-6 shrink-0 text-brand" />
          <div className="min-w-0 flex-1">
            <div className="font-extrabold">{justSent.status === 'scheduled' ? 'Campaign scheduled' : 'Campaign ready to go'}</div>
            <div className="text-sm text-ink/60">
              {justSent.recipients} {justSent.recipients === 1 ? 'person' : 'people'} by {CH[justSent.channel].label}. It sends as soon as texts are switched on for your account.
            </div>
          </div>
          <button type="button" onClick={() => setJustSent(null)} className="text-sm font-semibold text-ink/50 hover:text-ink">
            Close
          </button>
        </div>
      ) : null}

      <Segmented
        value={tab}
        onChange={setTab}
        className="max-w-sm"
        options={[
          { id: 'campaigns', label: 'Campaigns' },
          { id: 'auto', label: 'Automatic' },
        ]}
      />

      {tab === 'campaigns' ? (
        <div className="space-y-6">
          <div>
            <h2 className="mb-3 text-lg font-extrabold">Start from an idea</h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {TEMPLATES.map((t) => {
                const I = CH[t.channel].icon;
                return (
                  <button
                    key={t.title}
                    type="button"
                    onClick={() => setComposing({ channel: t.channel, audience: t.audience, body: t.body, name: t.title })}
                    className="group rounded-[24px] border border-brand-deep/[0.07] bg-white p-4 text-left shadow-soft transition-all hover:-translate-y-0.5 hover:border-brand/40"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-2xl">{t.emoji}</span>
                      <span className="flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 text-[10px] font-bold uppercase text-brand-deep">
                        <I className="h-3 w-3" /> {CH[t.channel].label}
                      </span>
                    </div>
                    <div className="mt-3 font-extrabold">{t.title}</div>
                    <div className="mt-1 line-clamp-2 text-xs text-ink/55">{fillText(t.body, { name: 'Alex', balance: 5, reward: brand.reward, shop: b.name, link: '' })}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <Card className="p-0 sm:p-0">
            <div className="flex items-center justify-between px-5 pb-2 pt-5 sm:px-6">
              <h2 className="text-lg font-extrabold">Your campaigns</h2>
              {campaigns.length ? (
                <Button size="sm" variant="outline" icon={<Plus className="h-4 w-4" />} onClick={() => setComposing({})}>
                  New
                </Button>
              ) : null}
            </div>
            {campaigns.length === 0 ? (
              <div className="flex flex-col items-center px-6 pb-10 pt-6 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-mint text-brand-deep">
                  <MessageSquare className="h-6 w-6" />
                </span>
                <p className="mt-4 font-extrabold">No campaigns yet</p>
                <p className="mt-1 max-w-xs text-sm text-ink/55">Pick an idea above or start from scratch — it takes about a minute.</p>
                <Button className="mt-5" icon={<Plus className="h-4 w-4" />} onClick={() => setComposing({})}>
                  New campaign
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-brand-deep/[0.06]">
                {campaigns.map((c) => {
                  const I = CH[c.channel].icon;
                  return (
                    <li key={c.id} className="flex items-center gap-3 px-5 py-4 sm:px-6">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-mint text-brand-deep">
                        <I className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-bold">{c.name}</div>
                        <div className="truncate text-xs text-ink/55">
                          {CH[c.channel].label} · {AUDIENCES.find((a) => a.id === c.audience)?.label} · {c.recipients} {c.recipients === 1 ? 'person' : 'people'}
                        </div>
                      </div>
                      <div className="hidden text-right text-xs text-ink/55 sm:block">{when(c)}</div>
                      {c.status === 'scheduled' ? (
                        <Pill tone="brand">
                          <CalendarClock className="h-3 w-3" /> Scheduled
                        </Pill>
                      ) : (
                        <Pill tone="warn">
                          <Clock className="h-3 w-3" /> Waiting
                        </Pill>
                      )}
                      <button
                        type="button"
                        aria-label="Delete"
                        onClick={() => {
                          const next = campaigns.filter((x) => x.id !== c.id);
                          setCampaigns(next);
                          store.saveCampaigns(b.id, next);
                        }}
                        className="rounded-full p-2 text-ink/30 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      ) : (
        <Automations autos={autos} onChange={saveAutos} brand={brand} />
      )}
    </div>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', on ? 'bg-brand' : 'bg-black/15')}>
      <span className={cn('absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all', on ? 'left-6' : 'left-1')} />
    </button>
  );
}

function Automations({ autos, onChange, brand }: { autos: Automation[]; onChange: (a: Automation[]) => void; brand: Brandish }) {
  const [open, setOpen] = useState<Automation['id'] | null>(null);
  const set = (id: Automation['id'], patch: Partial<Automation>) => onChange(autos.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  const live = autos.filter((a) => a.on).length;

  return (
    <div className="space-y-3">
      <p className="text-sm text-ink/60">
        These go out by themselves at the right moment. <span className="font-bold text-brand-deep">{live} switched on.</span>
      </p>
      {autos.map((a) => {
        const info = AUTOMATION_INFO[a.id];
        const isOpen = open === a.id;
        const sample = fillText(a.body, { name: 'Alex', balance: 7, reward: brand.reward, shop: brand.shop, link: brand.link.replace(/^https?:\/\//, '') });
        return (
          <Card key={a.id} className={cn('p-0 transition-all sm:p-0', a.on && 'border-brand/30')}>
            <div className="flex items-center gap-3 p-4 sm:gap-4 sm:p-5">
              <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl', a.on ? 'bg-mint' : 'bg-black/[0.04] grayscale')}>{info.emoji}</span>
              <button type="button" onClick={() => setOpen(isOpen ? null : a.id)} className="min-w-0 flex-1 text-left">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold">{info.title}</span>
                  <span className="rounded-full bg-mint px-2 py-0.5 text-[10px] font-bold uppercase text-brand-deep">{CH[a.channel].label}</span>
                </div>
                <div className="truncate text-sm text-ink/55">{a.id === 'miss' ? `After ${a.days ?? 30} days without a visit` : info.when}</div>
              </button>
              <Toggle
                on={a.on}
                onChange={(v) => {
                  set(a.id, { on: v });
                  toast.success(`${info.title} ${v ? 'switched on' : 'switched off'}`);
                }}
              />
            </div>
            {isOpen ? (
              <div className="grid gap-5 border-t border-brand-deep/[0.06] p-4 sm:p-5 md:grid-cols-[minmax(0,1fr)_auto]">
                <div className="space-y-4">
                  <div>
                    <div className="mb-1.5 text-[13px] font-semibold text-neutral-700">Send by</div>
                    <Segmented
                      value={a.channel}
                      onChange={(v) => set(a.id, { channel: v })}
                      className="max-w-xs"
                      options={(['wallet', 'sms', 'rcs'] as Channel[]).map((c) => ({ id: c, label: CH[c].label }))}
                    />
                  </div>
                  {a.id === 'miss' ? (
                    <div>
                      <div className="mb-1.5 text-[13px] font-semibold text-neutral-700">After how long?</div>
                      <Segmented value={a.days ?? 30} onChange={(v) => set(a.id, { days: v })} className="max-w-sm" options={[14, 30, 60, 90].map((d) => ({ id: d, label: `${d} days` }))} />
                    </div>
                  ) : null}
                  <div>
                    <div className="mb-1.5 text-[13px] font-semibold text-neutral-700">Message</div>
                    <Textarea value={a.body} onChange={(e) => set(a.id, { body: e.target.value })} rows={3} />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {TOKENS.map((t) => (
                        <button key={t.key} type="button" onClick={() => set(a.id, { body: `${a.body} ${t.key}` })} className="rounded-full bg-mint px-3 py-1 text-xs font-bold text-brand-deep hover:bg-brand-soft">
                          + {t.label}
                        </button>
                      ))}
                    </div>
                    {a.id === 'birthday' ? <p className="mt-2 text-xs text-ink/50">Needs their birthday — a birthday box gets added to the join page when texts go live.</p> : null}
                  </div>
                </div>
                <div className="flex justify-center">
                  <TextPreview channel={a.channel} shop={brand.shop} sender={brand.shop.slice(0, 11)} logo={brand.logo} colour={brand.colour} text={sample} rcs={{ title: info.title, button: 'Show my card', image: brand.photo }} scale={0.62} />
                </div>
              </div>
            ) : null}
          </Card>
        );
      })}
    </div>
  );
}
