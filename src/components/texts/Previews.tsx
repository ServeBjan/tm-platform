/** Live phone previews for a text: iPhone Messages (SMS), Google Messages (RCS) and a Wallet lock-screen alert. */
import type { ReactNode } from 'react';
import { BadgeCheck, ChevronLeft, ExternalLink, Phone as PhoneIcon, Video, Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';
import { mix, textOn } from '@/lib/colour';
import { OPT_OUT, type Channel } from '@/lib/texts';

export interface PreviewProps {
  channel: Channel;
  shop: string;
  sender: string;
  logo: string | null;
  colour: string;
  text: string;
  rcs: { title: string; button: string; image: string | null };
}

const W = 300;
const H = 610;

function Frame({ light, children }: { light: boolean; children: ReactNode }) {
  return (
    <div className="rounded-[2.6rem] bg-neutral-900 p-[9px] shadow-2xl ring-1 ring-black/40" style={{ width: W + 18 }}>
      <div className={cn('relative flex flex-col overflow-hidden rounded-[2.15rem]', light ? 'bg-white' : 'bg-black')} style={{ width: W, height: H }}>
        <div className={cn('absolute inset-x-0 top-0 z-20 flex h-10 items-center justify-between px-6 text-[12px] font-semibold', light ? 'text-neutral-900' : 'text-white')}>
          <span>9:41</span>
          <span className="h-[22px] w-[86px] rounded-full bg-black" />
          <span>100%</span>
        </div>
        {children}
      </div>
    </div>
  );
}

function Avatar({ logo, shop, colour, size = 40 }: { logo: string | null; shop: string; colour: string; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold" style={{ width: size, height: size, background: logo ? '#fff' : colour, color: textOn(colour), fontSize: size * 0.4 }}>
      {logo ? <img src={logo} alt="" className="h-full w-full object-contain p-1" /> : shop.slice(0, 1).toUpperCase()}
    </span>
  );
}

function Sms({ sender, text, logo, shop, colour }: PreviewProps) {
  return (
    <Frame light>
      <div className="flex flex-col items-center border-b border-black/5 bg-neutral-50/90 px-3 pb-2 pt-11">
        <div className="flex w-full items-center">
          <ChevronLeft className="h-6 w-6 text-[#0A84FF]" />
        </div>
        <div className="-mt-5">
          <Avatar logo={logo} shop={shop} colour={colour} size={44} />
        </div>
        <span className="mt-1 text-[11px] font-medium text-neutral-800">{sender || shop} ›</span>
      </div>
      <div className="flex-1 overflow-hidden px-3 py-3">
        <p className="mb-2 text-center text-[10px] text-neutral-400">
          <span className="font-semibold">Text Message</span> · Today 09:41
        </p>
        <div className="max-w-[82%] animate-rise whitespace-pre-wrap break-words rounded-[18px] rounded-bl-[6px] bg-[#E9E9EB] px-3 py-2 text-[13.5px] leading-snug text-neutral-900">
          {text || <span className="text-neutral-400">Your message…</span>}
          {text ? `\n\n${OPT_OUT}` : null}
        </div>
      </div>
      <div className="flex items-center gap-2 border-t border-black/5 px-3 py-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-neutral-100 text-lg text-neutral-400">+</span>
        <span className="flex-1 rounded-full border border-black/10 px-3 py-1.5 text-[12px] text-neutral-400">Text Message</span>
      </div>
    </Frame>
  );
}

function Rcs({ sender, text, logo, shop, colour, rcs }: PreviewProps) {
  const hero = rcs.image;
  return (
    <Frame light>
      <div className="flex items-center gap-2.5 bg-white px-3 pb-2.5 pt-11 shadow-[0_1px_0_rgba(0,0,0,.06)]">
        <ChevronLeft className="h-5 w-5 text-neutral-700" />
        <Avatar logo={logo} shop={shop} colour={colour} size={34} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1 text-[13px] font-semibold text-neutral-900">
            <span className="truncate">{sender || shop}</span>
            <BadgeCheck className="h-4 w-4 shrink-0 fill-[#1A73E8] text-white" />
          </div>
          <div className="text-[10px] text-neutral-500">Verified business</div>
        </div>
        <PhoneIcon className="h-4 w-4 text-neutral-600" />
        <Video className="h-4 w-4 text-neutral-600" />
      </div>
      <div className="flex-1 overflow-hidden bg-[#F7F9FC] px-3 py-3">
        <p className="mb-2 text-center text-[10px] text-neutral-400">Today · 09:41</p>
        <div className="flex animate-rise gap-2">
          <Avatar logo={logo} shop={shop} colour={colour} size={26} />
          <div className="w-[82%] overflow-hidden rounded-[18px] border border-black/[0.06] bg-white shadow-sm">
            <div className="relative h-[128px] w-full" style={{ background: `linear-gradient(135deg, ${colour}, ${mix(colour, '#000000', 0.4)})` }}>
              {hero ? <img src={hero} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center">{logo ? <img src={logo} alt="" className="h-14 max-w-[60%] object-contain" /> : <span className="text-2xl font-extrabold" style={{ color: textOn(colour) }}>{shop}</span>}</div>}
            </div>
            <div className="px-3 pb-3 pt-2.5">
              <div className="text-[14px] font-bold leading-tight text-neutral-900">{rcs.title || 'Your headline'}</div>
              <div className="mt-1 whitespace-pre-wrap break-words text-[12.5px] leading-snug text-neutral-600">{text || 'Your message…'}</div>
            </div>
            <div className="border-t border-black/[0.06]">
              <div className="flex items-center justify-center gap-1.5 py-2.5 text-[12.5px] font-semibold text-[#1A73E8]">
                <ExternalLink className="h-3.5 w-3.5" /> {rcs.button || 'Show my card'}
              </div>
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap justify-end gap-1.5 pl-8">
          {[rcs.button || 'Show my card', 'Stop offers'].map((c) => (
            <span key={c} className="rounded-full border border-[#1A73E8]/30 bg-white px-3 py-1 text-[11px] font-medium text-[#1A73E8]">
              {c}
            </span>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2 bg-white px-3 py-2.5">
        <span className="flex-1 rounded-full bg-[#EEF1F6] px-3 py-2 text-[12px] text-neutral-400">RCS message</span>
      </div>
    </Frame>
  );
}

function WalletAlert({ text, logo, shop, colour }: PreviewProps) {
  return (
    <Frame light={false}>
      <div className="absolute inset-0" style={{ background: `radial-gradient(120% 80% at 20% 10%, ${mix(colour, '#ffffff', 0.25)} 0%, ${colour} 45%, ${mix(colour, '#000000', 0.65)} 100%)` }} />
      <div className="relative z-10 flex flex-1 flex-col items-center px-3 pt-16 text-white">
        <div className="text-[13px] font-semibold opacity-85">Monday 30 November</div>
        <div className="text-[76px] font-bold leading-none tracking-tight">9:41</div>
        <div className="mt-8 w-full animate-rise rounded-[20px] bg-white/25 p-3 text-white shadow-lg backdrop-blur-xl">
          <div className="flex items-start gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[9px] bg-white">
              {logo ? <img src={logo} alt="" className="h-full w-full object-contain p-1" /> : <Wallet className="h-5 w-5 text-neutral-800" />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-[12.5px] font-semibold">
                <span className="truncate">{shop}</span>
                <span className="text-[11px] font-normal opacity-70">now</span>
              </div>
              <div className="mt-0.5 whitespace-pre-wrap break-words text-[12.5px] leading-snug">{text || 'Your message…'}</div>
            </div>
          </div>
        </div>
        <p className="mt-3 text-[10px] opacity-70">Shows on their lock screen from their wallet card</p>
      </div>
      <div className="relative z-10 flex justify-between px-12 pb-8 text-white/90">
        <span className="h-11 w-11 rounded-full bg-black/25 backdrop-blur" />
        <span className="h-11 w-11 rounded-full bg-black/25 backdrop-blur" />
      </div>
    </Frame>
  );
}

/** Scales the phone to fit the space it's given. */
export function TextPreview(p: PreviewProps & { scale?: number }) {
  const s = p.scale ?? 1;
  return (
    <div style={{ width: (W + 18) * s, height: (H + 18) * s }}>
      <div style={{ transform: `scale(${s})`, transformOrigin: '0 0', width: W + 18 }}>
        {p.channel === 'sms' ? <Sms {...p} /> : p.channel === 'rcs' ? <Rcs {...p} /> : <WalletAlert {...p} />}
      </div>
    </div>
  );
}
