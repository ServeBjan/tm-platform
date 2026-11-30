/** Build a campaign: how it goes, who gets it, what it says, when — with a live phone preview. */
import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, CalendarClock, Check, MessageSquare, Send, Smartphone, Sparkles, Users, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Card, Field, Input, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';
import { AUDIENCES, CHANNELS, TOKENS, cleanSender, fillText, smsParts, type Audience, type Campaign, type Channel } from '@/lib/texts';
import { TextPreview } from './Previews';

export interface Brandish {
  shop: string;
  logo: string | null;
  colour: string;
  photo: string | null;
  reward: string;
  link: string;
}

const CH_ICON: Record<Channel, typeof MessageSquare> = { sms: MessageSquare, rcs: Smartphone, wallet: Wallet };

export function Composer({
  brand,
  counts,
  start,
  onDone,
  onCancel,
}: {
  brand: Brandish;
  counts: Record<Channel, Record<Audience, number>>;
  start?: Partial<Pick<Campaign, 'channel' | 'audience' | 'body' | 'name'>>;
  onDone: (c: Campaign) => void;
  onCancel: () => void;
}) {
  const [channel, setChannel] = useState<Channel>(start?.channel ?? 'sms');
  const [audience, setAudience] = useState<Audience>(start?.audience ?? 'everyone');
  const [name, setName] = useState(start?.name ?? '');
  const [sender, setSender] = useState(cleanSender(brand.shop));
  const [body, setBody] = useState(start?.body ?? '');
  const [title, setTitle] = useState('');
  const [button, setButton] = useState('Show my card');
  const [when, setWhen] = useState<'now' | 'later'>('now');
  const [at, setAt] = useState(() => {
    const d = new Date(Date.now() + 86400000);
    d.setHours(11, 0, 0, 0);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  });
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);

  const recipients = counts[channel][audience];
  const sample = useMemo(() => fillText(body, { name: 'Alex', balance: 5, reward: brand.reward, shop: brand.shop, link: brand.link.replace(/^https?:\/\//, '') }), [body, brand]);
  const parts = smsParts(fillText(body, { name: 'Alexandra', balance: 10, reward: brand.reward, shop: brand.shop, link: brand.link.replace(/^https?:\/\//, '') }) + '\n\nReply STOP to opt out');
  const perPerson = channel === 'sms' ? parts.parts : channel === 'rcs' ? 1 : 0;
  const walletMax = 180;

  const insert = (t: string) => {
    const el = box.current;
    if (!el) return setBody((b) => b + t);
    const s = el.selectionStart ?? body.length;
    const e = el.selectionEnd ?? body.length;
    const next = body.slice(0, s) + t + body.slice(e);
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + t.length, s + t.length);
    });
  };

  const send = async () => {
    if (!body.trim()) return toast.error('Write your message first');
    if (channel === 'sms' && sender.replace(/[^A-Za-z]/g, '').length === 0) return toast.error('The sender name needs at least one letter');
    if (channel === 'wallet' && body.length > walletMax) return toast.error(`Wallet alerts need to be under ${walletMax} characters`);
    if (when === 'later' && new Date(at).getTime() < Date.now()) return toast.error('Pick a time in the future');
    if (!recipients) return toast.error('Nobody matches that group yet');
    setBusy(true);
    await new Promise((r) => setTimeout(r, 700));
    onDone({
      id: crypto.randomUUID(),
      name: name.trim() || body.trim().split(/\s+/).slice(0, 5).join(' '),
      channel,
      audience,
      sender,
      body,
      rcs: { title, button, link: brand.link, image: brand.photo },
      when,
      at: when === 'later' ? new Date(at).toISOString() : null,
      recipients,
      created_at: new Date().toISOString(),
      status: when === 'later' ? 'scheduled' : 'waiting',
    });
  };

  const step = (n: number, label: string, icon: typeof Users) => {
    const I = icon;
    return (
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-deep text-sm font-extrabold text-white">{n}</span>
        <h2 className="text-lg font-extrabold tracking-[-0.01em]">{label}</h2>
        <I className="ml-auto h-4 w-4 text-brand-deep/40" />
      </div>
    );
  };

  const preview = (scale: number) => (
    <TextPreview channel={channel} shop={brand.shop} sender={sender} logo={brand.logo} colour={brand.colour} text={sample} rcs={{ title, button, image: brand.photo }} scale={scale} />
  );

  return (
    <div className="mx-auto max-w-6xl px-4 pb-32 pt-6 sm:px-6 lg:px-10 lg:pt-10">
      <button type="button" onClick={onCancel} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink/55 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Texts
      </button>
      <h1 className="text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">New campaign</h1>
      <p className="mt-1 text-ink/60">Pick how it goes, who gets it and what it says. The phone shows exactly what they’ll see.</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <Card>
            {step(1, 'How should it go?', Send)}
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {CHANNELS.map((c) => {
                const I = CH_ICON[c.id];
                const on = channel === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setChannel(c.id)}
                    className={cn('relative rounded-2xl border-2 p-3 text-left transition-all sm:p-4', on ? 'border-brand bg-mint-2 shadow-soft' : 'border-brand-deep/10 hover:border-brand-deep/25')}
                  >
                    {on ? (
                      <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    ) : null}
                    <I className={cn('h-5 w-5', on ? 'text-brand-deep' : 'text-ink/40')} />
                    <div className="mt-2 font-extrabold">{c.label}</div>
                    <div className="text-xs text-ink/55">{c.blurb}</div>
                  </button>
                );
              })}
            </div>
            {channel === 'rcs' ? <p className="mt-3 rounded-2xl bg-mint-2 px-4 py-3 text-sm text-ink/70">Phones that can’t show RCS get it as a normal text instead, so nobody misses out.</p> : null}
            {channel === 'wallet' ? <p className="mt-3 rounded-2xl bg-mint-2 px-4 py-3 text-sm text-ink/70">Pops up on the lock screen of everyone with your card in their wallet. No cost per message.</p> : null}
          </Card>

          <Card>
            {step(2, 'Who gets it?', Users)}
            <div className="grid gap-2 sm:grid-cols-2">
              {AUDIENCES.map((a) => {
                const on = audience === a.id;
                const n = counts[channel][a.id];
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setAudience(a.id)}
                    className={cn('flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-all', on ? 'border-brand bg-mint-2' : 'border-brand-deep/10 hover:border-brand-deep/25')}
                  >
                    <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2', on ? 'border-brand bg-brand' : 'border-brand-deep/20')}>{on ? <span className="h-2 w-2 rounded-full bg-white" /> : null}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold">{a.label}</span>
                      <span className="block text-xs text-ink/55">{a.blurb}</span>
                    </span>
                    <span className={cn('rounded-full px-2.5 py-1 text-sm font-extrabold tabular-nums', on ? 'bg-brand text-white' : 'bg-mint text-brand-deep')}>{n}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-ink/50">{channel === 'wallet' ? 'Only people with your card in Apple or Google Wallet.' : 'Only people who said yes to offers and gave a mobile number.'}</p>
          </Card>

          <Card>
            {step(3, 'What does it say?', MessageSquare)}
            <div className="space-y-4">
              {channel !== 'wallet' ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Sent from" hint={channel === 'sms' ? 'Up to 11 letters or numbers' : 'Your verified business name'}>
                    <Input value={sender} onChange={(e) => setSender(cleanSender(e.target.value))} />
                  </Field>
                  <Field label="Campaign name" hint="Only you see this">
                    <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Double stamp Tuesday" />
                  </Field>
                </div>
              ) : (
                <Field label="Campaign name" hint="Only you see this">
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Reward reminder" />
                </Field>
              )}
              {channel === 'rcs' ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Headline">
                    <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. New winter menu ❄️" maxLength={60} />
                  </Field>
                  <Field label="Button">
                    <Input value={button} onChange={(e) => setButton(e.target.value)} maxLength={25} />
                  </Field>
                </div>
              ) : null}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-neutral-700">Message</span>
                  <span className="hidden items-center gap-1 text-xs text-ink/45 sm:flex">
                    <Sparkles className="h-3.5 w-3.5" /> Tap to personalise
                  </span>
                </div>
                <Textarea ref={box} value={body} onChange={(e) => setBody(e.target.value)} rows={5} placeholder="Hi {name}! …" />
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {TOKENS.map((t) => (
                    <button key={t.key} type="button" onClick={() => insert(t.key)} className="rounded-full bg-mint px-3 py-1 text-xs font-bold text-brand-deep hover:bg-brand-soft">
                      + {t.label}
                    </button>
                  ))}
                  <span className="ml-auto text-xs font-semibold tabular-nums text-ink/50">
                    {channel === 'sms' ? (
                      <>
                        {parts.chars} chars · {parts.parts} text{parts.parts === 1 ? '' : 's'}
                        {parts.unicode ? ' · emoji/special' : ''}
                      </>
                    ) : channel === 'wallet' ? (
                      <span className={body.length > walletMax ? 'text-rose-600' : ''}>
                        {body.length}/{walletMax}
                      </span>
                    ) : (
                      `${body.length} chars`
                    )}
                  </span>
                </div>
                {channel === 'sms' ? <p className="mt-2 text-xs text-ink/45">“Reply STOP to opt out” is added to the end for you.{parts.unicode ? ' Emoji make each text shorter (70 characters).' : ''}</p> : null}
              </div>
            </div>
          </Card>

          <Card>
            {step(4, 'When?', CalendarClock)}
            <div className="grid gap-2 sm:grid-cols-2">
              {(['now', 'later'] as const).map((w) => (
                <button key={w} type="button" onClick={() => setWhen(w)} className={cn('rounded-2xl border-2 px-4 py-3 text-left transition-all', when === w ? 'border-brand bg-mint-2' : 'border-brand-deep/10 hover:border-brand-deep/25')}>
                  <div className="font-bold">{w === 'now' ? 'Send now' : 'Schedule it'}</div>
                  <div className="text-xs text-ink/55">{w === 'now' ? 'Goes out straight away' : 'Pick a day and time'}</div>
                </button>
              ))}
            </div>
            {when === 'later' ? <Input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} className="mt-3" /> : null}
          </Card>

          <div className="flex justify-center lg:hidden">{preview(0.92)}</div>
        </div>

        <div className="hidden lg:block">
          <div className="sticky top-8 flex flex-col items-center">
            {preview(1)}
            <p className="mt-3 text-xs font-semibold text-ink/45">{channel === 'sms' ? 'iPhone · Messages' : channel === 'rcs' ? 'Android · Google Messages' : 'iPhone · Lock screen'}</p>
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 border-t border-brand-deep/[0.08] bg-white/95 backdrop-blur lg:bottom-0 lg:left-[248px]">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-10">
          <div className="min-w-0 flex-1">
            <div className="truncate font-extrabold">
              {recipients} {recipients === 1 ? 'person' : 'people'}
            </div>
            <div className="truncate text-xs text-ink/55">{channel === 'wallet' ? 'Free — wallet alert' : `${recipients * perPerson} message credit${recipients * perPerson === 1 ? '' : 's'}`}</div>
          </div>
          <Button variant="outline" className="hidden sm:inline-flex" onClick={() => toast('Test texts switch on once your number is connected')}>
            Send me a test
          </Button>
          <Button loading={busy} onClick={() => void send()} icon={when === 'later' ? <CalendarClock className="h-4 w-4" /> : <Send className="h-4 w-4" />}>
            {when === 'later' ? 'Schedule' : 'Send'}
          </Button>
        </div>
      </div>
    </div>
  );
}
