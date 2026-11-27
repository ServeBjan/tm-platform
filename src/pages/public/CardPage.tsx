/** A customer's own card: add it to Apple / Google Wallet, or just show this screen at the till. */
import { useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { Apple, PartyPopper } from 'lucide-react';
import { toast } from 'sonner';
import { Spinner } from '@/components/ui';
import { FitWidth } from '@/components/pass/Art';
import { ApplePoster } from '@/components/pass/Previews';
import { api } from '@/lib/api';
import { FUNCTIONS_URL } from '@/lib/config';
import { callFn } from '@/lib/supabase';
import { defaultDesign, normaliseDesign, type PassCtx } from '@/lib/pass';
import { mix, textOn } from '@/lib/colour';
import { BRAND } from '@/lib/brand';

const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
const isApple = /iPhone|iPad|iPod|Macintosh/.test(ua);
const isAndroid = /Android/.test(ua);

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" />
      <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" />
      <path fill="#FBBC05" d="M6.4 14a6 6 0 0 1 0-3.9V7.5H3.1a10 10 0 0 0 0 9z" />
      <path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8A10 10 0 0 0 3.1 7.5L6.4 10C7.2 7.8 9.4 6 12 6z" />
    </svg>
  );
}

export default function CardPage() {
  const { token = '' } = useParams();
  const [params] = useSearchParams();
  const q = useQuery({ queryKey: ['public-card', token], queryFn: () => api.publicCard(token), refetchInterval: 15_000 });
  const [googleBusy, setGoogleBusy] = useState(false);
  const c = q.data;

  const design = useMemo(() => {
    if (!c) return null;
    const b = c.business;
    const fb = defaultDesign({ name: b.name, logoUrl: b.logo_url, primary: b.brand?.primary ?? '#1E2A78', secondary: b.brand?.secondary ?? '#FFB703', photo: b.brand?.photos?.[0] ?? null }, c.program);
    return normaliseDesign(c.design, fb);
  }, [c]);

  if (q.isLoading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center">
        <Spinner />
      </div>
    );
  }
  if (!c || !design) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center p-6 text-center">
        <p className="text-lg font-semibold">We couldn’t find this card</p>
      </div>
    );
  }

  const ctx: PassCtx = { ...c.program, balance: c.balance, shop: c.business.name, name: c.name };
  const bg = c.business.brand?.primary ?? '#1E2A78';
  const ink = textOn(bg);

  const addGoogle = async () => {
    setGoogleBusy(true);
    try {
      const r = await callFn<{ url: string }>('google-pass', { token });
      window.location.href = r.url;
    } catch (e) {
      toast.error((e as Error).message || 'Google Wallet is still being set up — show this screen at the till for now.');
    } finally {
      setGoogleBusy(false);
    }
  };

  const appleBtn = (
    <a href={`${FUNCTIONS_URL}/apple-pass?t=${encodeURIComponent(token)}`} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-black text-[17px] font-semibold text-white shadow-lg transition active:scale-[.98]">
      <Apple className="h-5 w-5 fill-white" /> Add to Apple Wallet
    </a>
  );
  const googleBtn = (
    <button type="button" onClick={() => void addGoogle()} disabled={googleBusy} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white text-[17px] font-semibold text-ink shadow-lg ring-1 ring-black/10 transition active:scale-[.98] disabled:opacity-60">
      <GoogleMark /> Add to Google Wallet
    </button>
  );

  return (
    <div className="min-h-[100dvh]" style={{ background: `linear-gradient(180deg, ${bg} 0%, ${mix(bg, '#000000', 0.4)} 100%)`, color: ink }}>
      <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col items-center gap-6 px-5 py-8">
        {params.get('new') ? (
          <div className="flex animate-pop items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold backdrop-blur">
            <PartyPopper className="h-4 w-4" /> You’re in, {c.name}!
          </div>
        ) : null}
        <div className="w-full max-w-[320px] animate-rise">
          <FitWidth width={320}>
            <ApplePoster design={design} ctx={ctx} />
          </FitWidth>
        </div>
        <div className="w-full space-y-3">
          {isAndroid ? (
            <>
              {googleBtn}
              {appleBtn}
            </>
          ) : isApple ? (
            appleBtn
          ) : (
            <>
              {appleBtn}
              {googleBtn}
            </>
          )}
        </div>
        <div className="w-full rounded-3xl bg-white p-5 text-center text-ink">
          <div className="text-sm font-semibold">Or show this at the till</div>
          <div className="mx-auto mt-3 w-fit">
            <QRCodeSVG value={c.serial} size={150} />
          </div>
          <div className="mt-2 font-mono text-xs text-neutral-500">{c.serial}</div>
        </div>
        <p className="text-[11px] opacity-60">Powered by {BRAND.name}</p>
      </div>
    </div>
  );
}
