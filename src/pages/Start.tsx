/**
 * Sign-up — the first thing a business sees, so it has to feel amazing.
 *
 * 1. Paste your website or Instagram → we pull your name, logo, colours and photos.
 * 2. Your card builds itself live while you watch.
 * 3. Tweak: name, colours, stamps or points, the reward, the look.
 * 4. Make a login (last, once they're hooked).
 * 5. You're live: your own card on your phone, your counter QR code, your dashboard.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { toBlob } from 'html-to-image';
import { ArrowLeft, ArrowRight, Check, Coins, Download, ImagePlus, Link2, Loader2, Mail, Smartphone, Sparkles, Stamp, Upload, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Input, Logo } from '@/components/ui';
import { ApplePoster } from '@/components/pass/Previews';
import { FitWidth } from '@/components/pass/Art';
import { callFn, supabase } from '@/lib/supabase';
import { api } from '@/lib/api';
import { publishCard } from '@/lib/publish';
import { useSession } from '@/lib/session';
import { cn, slugify } from '@/lib/utils';
import { coloursFromImage, contrast, mix, normHex } from '@/lib/colour';
import { LOOKS, defaultDesign, type LookBrand, type PassCtx, type Program } from '@/lib/pass';

type Step = 'site' | 'scanning' | 'you' | 'earn' | 'look' | 'account' | 'inbox' | 'creating' | 'done';
const ORDER: Step[] = ['site', 'you', 'earn', 'look', 'account', 'done'];

interface Draft {
  name: string;
  website: string | null;
  logo: string | null;
  logoFile: File | null;
  primary: string;
  secondary: string;
  photos: string[];
  photo: string | null;
  photoFile: File | null;
  program: Program;
  lookId: string;
}

const START: Draft = {
  name: '',
  website: null,
  logo: null,
  logoFile: null,
  primary: '#1E2A78',
  secondary: '#FFB703',
  photos: [],
  photo: null,
  photoFile: null,
  program: { type: 'stamps', goal: 8, reward: 'Free coffee' },
  lookId: 'bold',
};

const PENDING = 'tm.pendingSignup';
const REWARDS = ['Free coffee', 'Free meal', 'Free dessert', '£5 off', '10% off', 'Free drink', 'Free haircut', 'Free side'];
const SWATCHES = ['#1E2A78', '#0F766E', '#B91C1C', '#7C3AED', '#111827', '#EA580C', '#DB2777', '#15803D', '#FFB703', '#F5F5F4'];

function pickColours(cands: string[], theme: string | null): { primary: string; secondary: string } | null {
  const list = [theme, ...cands].map((c) => normHex(c, '')).filter(Boolean);
  if (!list.length) return null;
  const primary = list[0];
  const secondary = list.slice(1).find((c) => contrast(c, primary) >= 1.8) ?? (contrast('#FFB703', primary) >= 1.8 ? '#FFB703' : mix(primary, '#FFFFFF', 0.75));
  return { primary, secondary };
}

/* ───────────────────────────── layout pieces ───────────────────────────── */

function Shell({ children, card, step }: { children: ReactNode; card: ReactNode; step: Step }) {
  const idx = ORDER.indexOf(step === 'scanning' ? 'site' : step === 'inbox' || step === 'creating' ? 'account' : step);
  return (
    <div className="min-h-[100dvh] bg-white text-ink lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* Form side */}
      <div className="relative flex min-h-[100dvh] flex-col px-5 sm:px-10 lg:px-16">
        <header className="flex h-20 items-center justify-between">
          <Link to="/">
            <Logo />
          </Link>
          <div className="flex items-center gap-1.5">
            {ORDER.map((s, i) => (
              <span key={s} className={cn('h-1.5 rounded-full transition-all duration-500', i <= idx ? 'w-6 bg-brand' : 'w-1.5 bg-brand-deep/15')} />
            ))}
          </div>
        </header>
        {/* Card on top on phones */}
        <div className="-mx-5 mb-6 flex justify-center overflow-hidden bg-brand-deep py-6 sm:-mx-10 lg:hidden">
          <div className="bg-grid pointer-events-none absolute inset-x-0 h-0" />
          {card}
        </div>
        <main className="mx-auto flex w-full max-w-[520px] flex-1 flex-col justify-center pb-12 lg:pb-16">{children}</main>
      </div>
      {/* Card side */}
      <div className="relative hidden overflow-hidden bg-brand-deep lg:flex lg:items-center lg:justify-center">
        <div className="bg-grid absolute inset-0 opacity-70" />
        <div className="absolute -right-32 -top-32 h-[420px] w-[420px] rounded-full bg-brand/40 blur-[110px]" />
        <div className="absolute -bottom-40 -left-24 h-[420px] w-[420px] rounded-full bg-lime/20 blur-[120px]" />
        <div className="relative">{card}</div>
        <p className="absolute bottom-8 left-0 right-0 text-center text-sm font-semibold text-ink/60">Your card, live — exactly how customers will see it</p>
      </div>
    </div>
  );
}

function FloatingCard({ children, small }: { children: ReactNode; small?: boolean }) {
  return (
    <div className={cn('relative', small ? '-my-[72px] scale-[0.62] sm:-my-12 sm:scale-75 lg:my-0 lg:scale-100' : '')}>
      <div className="absolute inset-8 rounded-[40px] bg-black/40 blur-3xl" />
      <div className="relative animate-float">{children}</div>
    </div>
  );
}

function Title({ eyebrow, children, sub }: { eyebrow?: string; children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="animate-rise">
      {eyebrow ? <p className="mb-3 inline-flex rounded-full bg-brand-soft px-3 py-1 text-[12px] font-bold uppercase tracking-[0.12em] text-brand-deep">{eyebrow}</p> : null}
      <h1 className="text-[36px] font-extrabold leading-[1.04] tracking-[-0.03em] sm:text-5xl">{children}</h1>
      {sub ? <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-ink/65">{sub}</p> : null}
    </div>
  );
}

function Back({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-ink/55 hover:text-ink">
      <ArrowLeft className="h-4 w-4" /> Back
    </button>
  );
}

const darkInput = '';

/* ───────────────────────────── page ───────────────────────────── */

export default function Start() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { session, refresh, pick } = useSession();
  const [step, setStep] = useState<Step>('site');
  const [d, setD] = useState<Draft>(START);
  const [url, setUrl] = useState('');
  const [found, setFound] = useState<string[]>([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<{ slug: string; token: string | null } | null>(null);
  const [drawn, setDrawn] = useState<{ done: number; total: number } | null>(null);
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));

  const lookBrand: LookBrand = useMemo(
    () => ({ name: d.name || 'Your business', logoUrl: d.logo, primary: d.primary, secondary: d.secondary, photo: d.photo }),
    [d.name, d.logo, d.primary, d.secondary, d.photo],
  );
  const design = useMemo(() => defaultDesign(lookBrand, d.program, d.lookId), [lookBrand, d.program, d.lookId]);
  const ctx: PassCtx = useMemo(
    () => ({ ...d.program, balance: d.program.type === 'stamps' ? Math.max(1, Math.min(d.program.goal - 2, 5)) : Math.round(d.program.goal * 0.6), shop: d.name || 'Your business', name: 'Alex' }),
    [d.program, d.name],
  );

  /* Pick up a sign-up that was waiting for an email confirmation. */
  const resumed = useRef(false);
  useEffect(() => {
    if (resumed.current || !session) return;
    let saved: (Omit<Draft, 'logoFile' | 'photoFile'> & { email?: string }) | null = null;
    try {
      saved = JSON.parse(localStorage.getItem(PENDING) || 'null');
    } catch {
      saved = null;
    }
    if (!saved || (!params.get('resume') && step !== 'inbox')) return;
    resumed.current = true;
    const draft = { ...START, ...saved, logoFile: null, photoFile: null };
    setD(draft);
    void create(draft);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  /* 1 → scanning */
  const scan = async () => {
    const input = url.trim();
    if (!input) {
      setStep('you');
      return;
    }
    setStep('scanning');
    setFound([]);
    const steps = ['Reading your website', 'Finding your logo', 'Picking your colours', 'Choosing your best photo', 'Building your card'];
    const ticker = (async () => {
      for (const s of steps) {
        setFound((f) => [...f, s]);
        await new Promise((r) => setTimeout(r, 620));
      }
    })();
    try {
      const res = await callFn<{ name: string | null; logo: string | null; photos: string[]; themeColor: string | null; website?: string }>('brand-scan', { url: input });
      const cols = res.logo ? await coloursFromImage(res.logo) : [];
      const picked = pickColours(cols, res.themeColor);
      await ticker;
      set({
        name: res.name || d.name,
        website: res.website ?? input,
        logo: res.logo,
        photos: res.photos ?? [],
        photo: res.photos?.[0] ?? null,
        lookId: res.photos?.length ? 'photo' : 'bold',
        ...(picked ?? {}),
      });
      if (!res.name && !res.logo) toast.message("Couldn't read that site — no problem, add your details below.");
    } catch {
      await ticker;
      toast.message("Couldn't read that site — no problem, add your details below.");
    }
    setStep('you');
  };

  /* Pictures picked before there's an account stay on the device until sign-up. */
  const fileRef = useRef<HTMLInputElement>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const onLogo = async (f: File | undefined) => {
    if (!f) return;
    const u = URL.createObjectURL(f);
    const picked = pickColours(await coloursFromImage(u), null);
    set({ logo: u, logoFile: f, ...(picked ?? {}) });
  };
  const onPhoto = (f: File | undefined) => {
    if (!f) return;
    const u = URL.createObjectURL(f);
    set({ photo: u, photoFile: f, photos: [u, ...d.photos], lookId: 'photo' });
  };

  /* Account + business. Safe to press again: the business is only ever made once. */
  const madeRef = useRef<{ id: string; slug: string } | null>(null);
  const create = async (draft: Draft) => {
    setStep('creating');
    try {
      if (!madeRef.current) {
        madeRef.current = await api.createBusiness({
          name: draft.name.trim() || 'My business',
          slug: slugify(draft.name),
          logo: draft.logo && !draft.logo.startsWith('blob:') ? draft.logo : null,
          brand: { primary: draft.primary, secondary: draft.secondary, photos: draft.photos.filter((p) => !p.startsWith('blob:')) },
          website: draft.website,
          program: draft.program,
          design: defaultDesign(
            { name: draft.name, logoUrl: draft.logo?.startsWith('blob:') ? null : draft.logo, primary: draft.primary, secondary: draft.secondary, photo: draft.photo?.startsWith('blob:') ? null : draft.photo },
            draft.program,
            draft.lookId,
          ),
        });
      }
      const made1 = madeRef.current;
      // Pictures chosen before sign-up go up now. If one fails the card is still made without it.
      let logo = draft.logo?.startsWith('blob:') ? null : draft.logo;
      let photo = draft.photo?.startsWith('blob:') ? null : draft.photo;
      if (draft.logoFile) {
        try {
          logo = await api.upload(`b/${made1.id}/logo-${Date.now()}.${draft.logoFile.name.split('.').pop() || 'png'}`, draft.logoFile, draft.logoFile.type);
          await supabase.from('businesses').update({ logo_url: logo }).eq('id', made1.id);
        } catch {
          logo = null;
        }
      }
      if (draft.photoFile) {
        try {
          photo = await api.upload(`b/${made1.id}/photo-${Date.now()}.${draft.photoFile.name.split('.').pop() || 'jpg'}`, draft.photoFile, draft.photoFile.type);
        } catch {
          photo = null;
        }
      }
      // Draw the card art (one per step of progress) so wallet cards can be issued straight away.
      try {
        await publishCard(made1.id, defaultDesign({ name: draft.name, logoUrl: logo, primary: draft.primary, secondary: draft.secondary, photo }, draft.program, draft.lookId), draft.program, draft.name, (done, total) => setDrawn({ done, total }));
      } catch {
        /* the dashboard's designer shows "Publish" until the art is saved */
      }
      localStorage.removeItem(PENDING);
      // Their own card, so they can see it on their phone straight away.
      const me = (await supabase.auth.getUser()).data.user;
      let token: string | null = null;
      try {
        token = (await api.publicJoin(made1.slug, 'You (owner)', '', me?.email ?? '', false)).token;
      } catch {
        token = null;
      }
      await refresh();
      pick(made1.id);
      setMade({ slug: made1.slug, token });
      setStep('done');
    } catch (e) {
      toast.error((e as Error).message);
      setStep('account');
    }
  };

  const signUp = async () => {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return toast.error('Please check your email address');
    if (password.length < 8) return toast.error('Use at least 8 characters for your password');
    setBusy(true);
    try {
      if (session) {
        await create(d);
        return;
      }
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: `${window.location.origin}/start?resume=1` },
      });
      if (error) {
        if (/registered|exists/i.test(error.message)) {
          const s = await supabase.auth.signInWithPassword({ email: email.trim(), password });
          if (s.error) throw new Error('That email already has an account — check your password or log in.');
          await create(d);
          return;
        }
        throw error;
      }
      if (data.session) {
        await create(d);
      } else {
        const { logoFile: _l, photoFile: _p, ...keep } = d;
        void _l;
        void _p;
        localStorage.setItem(PENDING, JSON.stringify({ ...keep, logo: keep.logo?.startsWith('blob:') ? null : keep.logo, photo: keep.photo?.startsWith('blob:') ? null : keep.photo, email }));
        setStep('inbox');
      }
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  /* ───────────── the card on the right ───────────── */
  const card = (
    <FloatingCard small={step !== 'done'}>
      {step === 'scanning' ? (
        <div className="relative w-[320px] overflow-hidden rounded-[22px] bg-white/[0.08] ring-1 ring-white/15" style={{ aspectRatio: '1074 / 1344' }}>
          <div className="absolute inset-0 animate-shimmer bg-[linear-gradient(110deg,transparent_25%,rgba(255,255,255,.10)_50%,transparent_75%)] bg-[length:200%_100%]" />
          <div className="absolute inset-x-6 bottom-8 space-y-3">
            <div className="h-6 w-2/3 rounded-full bg-white/15" />
            <div className="h-4 w-1/2 rounded-full bg-white/15" />
            <div className="mx-auto mt-6 h-24 w-24 rounded-xl bg-white/15" />
          </div>
        </div>
      ) : (
        <div key={`${design.lookId}-${d.primary}-${d.logo}`} className="animate-pop">
          <ApplePoster design={design} ctx={ctx} />
        </div>
      )}
    </FloatingCard>
  );

  /* ───────────── steps ───────────── */
  let body: ReactNode = null;

  if (step === 'site') {
    body = (
      <div className="space-y-8">
        <Title eyebrow="Free to start · 2 minutes" sub="Paste your website and we’ll build a beautiful Apple Wallet and Google Wallet loyalty card for you — logo, colours and all.">
          Your loyalty card, <span className="text-brand">built for you</span>.
        </Title>
        <form
          className="animate-rise space-y-3 [animation-delay:120ms]"
          onSubmit={(e) => {
            e.preventDefault();
            void scan();
          }}
        >
          <div className="relative">
            <Link2 className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/45" />
            <Input autoFocus value={url} onChange={(e) => setUrl(e.target.value)} placeholder="yourbusiness.co.uk or @instagram" className={cn('h-16 rounded-2xl pl-12 text-lg', darkInput)} inputMode="url" autoCapitalize="none" autoCorrect="off" />
          </div>
          <Button type="submit" size="lg" className="h-16 w-full text-lg" icon={<Wand2 className="h-5 w-5" />}>
            Build my card
          </Button>
          <button type="button" onClick={() => setStep('you')} className="w-full py-2 text-sm font-medium text-ink/55 hover:text-ink">
            No website? Start from scratch
          </button>
        </form>
        <div className="animate-rise grid grid-cols-3 gap-3 text-center text-[13px] text-ink/60 [animation-delay:220ms]">
          {[
            ['No app to download', <Smartphone key="a" className="mx-auto mb-1.5 h-5 w-5 text-brand" />],
            ['iPhone & Android', <Sparkles key="b" className="mx-auto mb-1.5 h-5 w-5 text-brand" />],
            ['Live in minutes', <Check key="c" className="mx-auto mb-1.5 h-5 w-5 text-brand" />],
          ].map(([t, i]) => (
            <div key={String(t)} className="rounded-2xl bg-mint px-2 py-3">
              {i}
              {t}
            </div>
          ))}
        </div>
        <p className="text-sm text-ink/50">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-brand-deep hover:underline">
            Log in
          </Link>
        </p>
      </div>
    );
  }

  if (step === 'scanning') {
    body = (
      <div className="space-y-8">
        <Title eyebrow="Hang tight">Building your card…</Title>
        <ul className="space-y-3">
          {found.map((s, i) => (
            <li key={s} className="flex animate-rise items-center gap-3 text-lg text-ink">
              {i < found.length - 1 ? (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white">
                  <Check className="h-4 w-4" />
                </span>
              ) : (
                <Loader2 className="h-7 w-7 animate-spin text-brand" />
              )}
              {s}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (step === 'you') {
    body = (
      <div className="space-y-7">
        <Back onClick={() => setStep('site')} />
        <Title eyebrow="Step 1 of 4" sub={d.logo ? 'We found these — change anything that isn’t quite right.' : 'Add your name and logo and we’ll take it from there.'}>
          Is this you?
        </Title>
        <div className="animate-rise space-y-5 [animation-delay:100ms]">
          <label className="block space-y-2">
            <span className="text-sm font-semibold text-ink/70">Business name</span>
            <Input value={d.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. The Coffee Corner" className={cn('h-14 text-lg', darkInput)} maxLength={60} />
          </label>
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-32 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-mint p-2.5">
              {d.logo ? <img src={d.logo} alt="" className="max-h-full max-w-full object-contain" /> : <ImagePlus className="h-6 w-6 text-neutral-400" />}
            </div>
            <div className="space-y-2">
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => void onLogo(e.target.files?.[0])} />
              <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} icon={<Upload className="h-4 w-4" />}>
                {d.logo ? 'Change logo' : 'Upload logo'}
              </Button>
              <p className="text-xs text-ink/50">A logo with a see-through background looks best.</p>
            </div>
          </div>
          <div className="space-y-2">
            <span className="text-sm font-semibold text-ink/70">Your colours</span>
            <div className="flex flex-wrap items-center gap-3">
              {(['primary', 'secondary'] as const).map((k) => (
                <label key={k} className="relative flex cursor-pointer items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-3 ring-1 ring-brand-deep/15">
                  <span className="h-8 w-8 rounded-full ring-2 ring-white shadow" style={{ background: d[k] }} />
                  <span className="text-sm">{k === 'primary' ? 'Main' : 'Highlight'}</span>
                  <input type="color" value={d[k].toLowerCase()} onChange={(e) => set({ [k]: e.target.value.toUpperCase() } as Partial<Draft>)} className="absolute inset-0 cursor-pointer opacity-0" aria-label={k === 'primary' ? 'Main colour' : 'Highlight colour'} />
                </label>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {SWATCHES.map((c) => (
                <button key={c} type="button" aria-label={`Use ${c}`} onClick={() => set({ primary: c, secondary: contrast(d.secondary, c) >= 1.8 ? d.secondary : '#FFB703' })} className="h-7 w-7 rounded-full ring-2 ring-white shadow transition hover:scale-110" style={{ background: c }} />
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <span className="text-sm font-semibold text-ink/70">Photo for your card</span>
            <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              <input ref={photoRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => onPhoto(e.target.files?.[0])} />
              <button type="button" onClick={() => photoRef.current?.click()} className="flex h-20 w-20 shrink-0 flex-col items-center justify-center gap-1 rounded-2xl bg-mint text-xs font-semibold text-brand-deep hover:bg-brand-soft">
                <Upload className="h-5 w-5" /> Upload
              </button>
              {d.photos.map((p) => (
                <button key={p} type="button" onClick={() => set({ photo: p, lookId: 'photo' })} className={cn('h-20 w-20 shrink-0 overflow-hidden rounded-2xl ring-2 transition', d.photo === p ? 'ring-brand' : 'ring-transparent opacity-80 hover:opacity-100')}>
                  <img src={p} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
              {d.photo ? (
                <button type="button" onClick={() => set({ photo: null, lookId: d.lookId === 'photo' ? 'bold' : d.lookId })} className="flex h-20 shrink-0 items-center px-3 text-xs text-ink/55 hover:text-ink">
                  No photo
                </button>
              ) : null}
            </div>
          </div>
        </div>
        <Button size="lg" className="w-full" disabled={!d.name.trim()} onClick={() => setStep('earn')}>
          Looks good <ArrowRight className="h-5 w-5" />
        </Button>
      </div>
    );
  }

  if (step === 'earn') {
    const p = d.program;
    const setP = (x: Partial<Program>) => set({ program: { ...p, ...x } });
    body = (
      <div className="space-y-7">
        <Back onClick={() => setStep('you')} />
        <Title eyebrow="Step 2 of 4" sub="Keep it simple — you can change this any time.">
          How do customers earn?
        </Title>
        <div className="animate-rise grid grid-cols-2 gap-3 [animation-delay:100ms]">
          {(
            [
              ['stamps', 'Stamps', 'A stamp every visit', <Stamp key="s" className="h-6 w-6" />],
              ['points', 'Points', 'Points for what they spend', <Coins key="p" className="h-6 w-6" />],
            ] as const
          ).map(([id, t, h, icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setP({ type: id, goal: id === 'stamps' ? 8 : 100 })}
              className={cn('rounded-2xl p-4 text-left ring-1 transition', p.type === id ? 'bg-brand-deep text-white ring-brand-deep' : 'bg-white ring-brand-deep/15 hover:bg-mint-2')}
            >
              <span className={cn('mb-3 flex h-11 w-11 items-center justify-center rounded-xl', p.type === id ? 'bg-brand text-white' : 'bg-brand-soft text-brand-deep')}>{icon}</span>
              <span className="block font-semibold">{t}</span>
              <span className={cn('block text-sm', p.type === id ? 'text-white/70' : 'text-ink/55')}>{h}</span>
            </button>
          ))}
        </div>
        <div className="animate-rise space-y-3 [animation-delay:160ms]">
          <span className="text-sm font-semibold text-ink/70">{p.type === 'stamps' ? 'Stamps for a reward' : 'Points for a reward (1 point per £1)'}</span>
          <div className="flex flex-wrap gap-2">
            {(p.type === 'stamps' ? [5, 6, 8, 10, 12] : [50, 100, 150, 200, 500]).map((n) => (
              <button key={n} type="button" onClick={() => setP({ goal: n })} className={cn('h-12 min-w-[56px] rounded-full px-4 text-lg font-bold ring-1 transition', p.goal === n ? 'bg-brand text-white ring-brand' : 'bg-white ring-brand-deep/15 hover:bg-mint-2')}>
                {n}
              </button>
            ))}
          </div>
        </div>
        <div className="animate-rise space-y-3 [animation-delay:220ms]">
          <span className="text-sm font-semibold text-ink/70">The reward</span>
          <Input value={p.reward} onChange={(e) => setP({ reward: e.target.value })} maxLength={40} className={cn('h-14 text-lg', darkInput)} />
          <div className="flex flex-wrap gap-2">
            {REWARDS.map((r) => (
              <button key={r} type="button" onClick={() => setP({ reward: r })} className={cn('rounded-full px-3 py-1.5 text-sm ring-1 transition', p.reward === r ? 'bg-brand-deep text-white ring-brand-deep' : 'bg-white text-ink/75 ring-brand-deep/15 hover:bg-mint-2')}>
                {r}
              </button>
            ))}
          </div>
        </div>
        <Button size="lg" className="w-full" disabled={!p.reward.trim()} onClick={() => setStep('look')}>
          Next <ArrowRight className="h-5 w-5" />
        </Button>
      </div>
    );
  }

  if (step === 'look') {
    body = (
      <div className="space-y-7">
        <Back onClick={() => setStep('earn')} />
        <Title eyebrow="Step 3 of 4" sub="All made from your logo and colours. You can design every detail later.">
          Pick your look
        </Title>
        <div className="animate-rise grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 [animation-delay:100ms]">
          {LOOKS.filter((l) => l.id !== 'photo' || d.photo).map((l) => {
            const look = defaultDesign(lookBrand, d.program, l.id);
            return (
              <button key={l.id} type="button" onClick={() => set({ lookId: l.id })} className={cn('group rounded-2xl p-2 text-left ring-2 transition', d.lookId === l.id ? 'bg-brand-soft ring-brand' : 'ring-transparent hover:bg-mint-2')}>
                <FitWidth width={320} className="pointer-events-none">
                  <ApplePoster design={look} ctx={ctx} />
                </FitWidth>
                <div className="px-1 pb-1 pt-2 text-sm font-semibold">{l.name}</div>
              </button>
            );
          })}
        </div>
        <Button size="lg" className="w-full" onClick={() => (session ? void create(d) : setStep('account'))}>
          {session ? 'Create my card' : 'Love it'} <ArrowRight className="h-5 w-5" />
        </Button>
      </div>
    );
  }

  if (step === 'account') {
    body = (
      <div className="space-y-7">
        <Back onClick={() => setStep('look')} />
        <Title eyebrow="Last step" sub="So you can manage your card, see who’s joined and send offers.">
          Save your card
        </Title>
        <form
          className="animate-rise space-y-3 [animation-delay:100ms]"
          onSubmit={(e) => {
            e.preventDefault();
            void signUp();
          }}
        >
          <Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email" className={cn('h-14 text-lg', darkInput)} />
          <Input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Make a password (8+ characters)" className={cn('h-14 text-lg', darkInput)} />
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            Create my card
          </Button>
          <p className="text-center text-xs text-ink/45">Free to start. No card details needed.</p>
        </form>
      </div>
    );
  }

  if (step === 'inbox') {
    body = (
      <div className="space-y-6">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-white">
          <Mail className="h-7 w-7" />
        </span>
        <Title sub={<>We’ve sent a link to <b className="text-ink">{email}</b>. Tap it and your card goes live straight away — everything you’ve done is saved.</>}>Check your inbox</Title>
      </div>
    );
  }

  if (step === 'creating') {
    body = (
      <div className="space-y-6">
        <Loader2 className="h-10 w-10 animate-spin text-brand" />
        <Title sub={drawn ? 'Drawing your card for every step of progress, so each customer sees their own.' : undefined}>Making your card live…</Title>
        {drawn ? (
          <div className="max-w-md space-y-2">
            <div className="h-2 overflow-hidden rounded-full bg-mint">
              <div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${Math.round((drawn.done / Math.max(1, drawn.total)) * 100)}%` }} />
            </div>
            <p className="text-sm text-ink/55">
              {drawn.done} of {drawn.total}
            </p>
          </div>
        ) : null}
      </div>
    );
  }

  if (step === 'done' && made) {
    const joinUrl = `${window.location.origin}/j/${made.slug}`;
    const mineUrl = made.token ? `${window.location.origin}/c/${made.token}` : null;
    body = (
      <div className="space-y-7">
        <Title eyebrow="You’re live 🎉" sub="Customers scan your QR code, tap Add to Wallet, and they’re in. No app, no plastic.">
          Your card is ready
        </Title>
        <div className="animate-rise grid gap-3 sm:grid-cols-2 [animation-delay:100ms]">
          {mineUrl ? (
            <a href={mineUrl} target="_blank" rel="noreferrer" className="rounded-3xl bg-white p-4 text-ink transition hover:-translate-y-0.5">
              <QRCodeSVG value={mineUrl} size={132} className="mx-auto" />
              <div className="mt-3 text-center text-sm font-semibold">Scan to add it to your phone</div>
              <div className="text-center text-xs text-neutral-500">See exactly what customers see</div>
            </a>
          ) : null}
          <CounterPoster url={joinUrl} name={d.name} primary={d.primary} />
        </div>
        <Button size="lg" className="w-full" onClick={() => navigate('/app')}>
          Open my dashboard <ArrowRight className="h-5 w-5" />
        </Button>
      </div>
    );
  }

  return (
    <Shell step={step} card={card}>
      {body}
    </Shell>
  );
}

/** The counter sign: QR code + "Scan to join", downloadable as a picture to print. */
function CounterPoster({ url, name, primary }: { url: string; name: string; primary: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const download = async () => {
    if (!ref.current) return;
    setBusy(true);
    try {
      const blob = await toBlob(ref.current, { pixelRatio: 4, cacheBust: true });
      if (!blob) throw new Error();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${slugify(name)}-loyalty-qr.png`;
      a.click();
    } catch {
      toast.error('Could not make the picture');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="rounded-3xl bg-mint p-3">
      <div ref={ref} className="rounded-2xl p-4 text-center text-white" style={{ background: primary }}>
        <div className="text-[13px] font-bold uppercase tracking-widest opacity-80">{name || 'Our loyalty card'}</div>
        <div className="mx-auto my-2.5 w-fit rounded-xl bg-white p-2">
          <QRCodeSVG value={url} size={104} />
        </div>
        <div className="text-lg font-extrabold leading-tight">Scan to join</div>
        <div className="text-[11px] opacity-80">Add it to Apple or Google Wallet</div>
      </div>
      <Button variant="dark" size="sm" className="mt-3 w-full" loading={busy} onClick={() => void download()} icon={<Download className="h-4 w-4" />}>
        Download for your counter
      </Button>
      <p className="mt-2 break-all text-center text-[11px] text-ink/50">{url.replace(/^https?:\/\//, '')}</p>
    </div>
  );
}

