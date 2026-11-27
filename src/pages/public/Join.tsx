/** The page customers land on from the counter QR code: see the card, type your name, get it. */
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Input, Spinner } from '@/components/ui';
import { FitWidth } from '@/components/pass/Art';
import { ApplePoster } from '@/components/pass/Previews';
import { api } from '@/lib/api';
import { defaultDesign, normaliseDesign, type PassCtx } from '@/lib/pass';
import { mix, textOn } from '@/lib/colour';
import { BRAND } from '@/lib/brand';

export default function Join() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const q = useQuery({ queryKey: ['public-business', slug], queryFn: () => api.publicBusiness(slug) });
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(true);
  const [busy, setBusy] = useState(false);
  const b = q.data;

  const design = useMemo(() => {
    if (!b) return null;
    const fb = defaultDesign({ name: b.name, logoUrl: b.logo_url, primary: b.brand?.primary ?? '#1E2A78', secondary: b.brand?.secondary ?? '#FFB703', photo: b.brand?.photos?.[0] ?? null }, b.program);
    return normaliseDesign(b.design, fb);
  }, [b]);

  if (q.isLoading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center">
        <Spinner />
      </div>
    );
  }
  if (!b || !design) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center p-6 text-center">
        <div>
          <p className="text-lg font-semibold">This card isn’t available</p>
          <p className="text-neutral-500">Check the link or ask the staff.</p>
        </div>
      </div>
    );
  }
  const ctx: PassCtx = { ...b.program, balance: 0, shop: b.name, name: name.trim() || 'Your name' };
  const bg = b.brand?.primary ?? '#1E2A78';
  const ink = textOn(bg);

  const submit = async () => {
    if (!name.trim()) return toast.error('Please add your name');
    if (!phone.trim() && !email.trim()) return toast.error('Please add your mobile number or email');
    setBusy(true);
    try {
      const r = await api.publicJoin(slug, name, phone, email, consent);
      navigate(`/c/${r.token}?new=1`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[100dvh]" style={{ background: `linear-gradient(180deg, ${bg} 0%, ${mix(bg, '#000000', 0.35)} 100%)`, color: ink }}>
      <div className="mx-auto flex min-h-[100dvh] max-w-5xl flex-col gap-8 px-5 py-8 lg:grid lg:grid-cols-2 lg:items-center lg:gap-16">
        <div className="mx-auto w-full max-w-[280px] animate-rise lg:max-w-[340px]">
          <FitWidth width={320}>
            <ApplePoster design={design} ctx={ctx} />
          </FitWidth>
        </div>
        <div className="w-full animate-rise rounded-[28px] bg-white p-6 text-ink shadow-2xl [animation-delay:120ms] sm:p-8">
          <h1 className="font-display text-3xl font-bold leading-tight tracking-tight">Join {b.name}</h1>
          <p className="mt-2 text-neutral-500">
            {b.program.type === 'stamps' ? `Collect ${b.program.goal} stamps and get ${b.program.reward}.` : `Earn points every visit — ${b.program.goal} gets you ${b.program.reward}.`} It lives in your Apple or Google Wallet.
          </p>
          <form
            className="mt-6 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your first name" autoComplete="given-name" maxLength={40} />
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile number" type="tel" autoComplete="tel" inputMode="tel" />
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email (optional)" type="email" autoComplete="email" />
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-[#F6F7FB] p-3 text-sm">
              <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 ${consent ? 'border-brand bg-brand text-white' : 'border-black/20 bg-white'}`}>{consent ? <Check className="h-3.5 w-3.5" /> : null}</span>
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="sr-only" />
              <span>Send me offers from {b.name} by text and email. I can stop any time.</span>
            </label>
            <Button type="submit" size="lg" className="w-full" loading={busy}>
              Get my card
            </Button>
          </form>
          <p className="mt-4 text-center text-[11px] text-neutral-400">Powered by {BRAND.name}</p>
        </div>
      </div>
    </div>
  );
}
