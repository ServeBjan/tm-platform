/**
 * How the card looks in Apple Wallet (iOS 27 poster, and older iPhones) and Google Wallet.
 * Both phones lay the card out themselves — these copy their layouts closely.
 */
import { useState, type ReactNode } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Gift, IdCard, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { textOn } from '@/lib/colour';
import { ACTIONS, ART_H, ART_W, HERO_BAND, HERO_H, HERO_W, fill, type CardDesign, type PassCtx } from '@/lib/pass';
import { Art, Scaled, useBoxWidth } from './Art';

const W = 320;
const FAKE_ID = '6034 2219 8841';

function Barcode({ kind, size }: { kind: CardDesign['barcode']; size: number }) {
  if (kind === 'qr') return <QRCodeSVG value="TM-WALLET-PREVIEW" size={size} level="M" />;
  const bars = '1101001100100101101100110100101100110010110100110011010010110011'.split('');
  return (
    <div className="flex items-stretch" style={{ height: size * 0.42, width: size * 1.6 }}>
      {bars.map((b, i) => (
        <div key={i} style={{ flex: 1, background: b === '1' ? '#000' : 'transparent' }} />
      ))}
    </div>
  );
}

function Logo({ url, h, round }: { url: string | null; h: number; round?: boolean }) {
  if (!url) return null;
  return (
    <img
      src={url}
      alt=""
      crossOrigin="anonymous"
      className={cn('object-contain', round && 'rounded-full bg-white object-cover')}
      style={round ? { width: h, height: h } : { maxHeight: h, maxWidth: h * 4.2 }}
    />
  );
}

/** iOS 27 "Poster Generic": artwork fills the card, Wallet draws the rest over it. */
export function ApplePoster({ design, ctx }: { design: CardDesign; ctx: PassCtx }) {
  const c = design.colours;
  const [title, ...rest] = design.primary;
  return (
    <div style={{ width: W }}>
      <div className="relative overflow-hidden shadow-2xl" style={{ width: W, aspectRatio: `${ART_W} / ${ART_H}`, borderRadius: 22, color: c.text }}>
        <div className="absolute inset-0">
          <Scaled width={ART_W} height={ART_H}>
            <Art design={design} ctx={ctx} />
          </Scaled>
        </div>
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3.5">
          <div className="flex min-w-0 items-center gap-2">
            <Logo url={design.logoUrl} h={26} />
            {!design.logoUrl ? <span className="truncate text-[14px] font-semibold drop-shadow">{design.logoText}</span> : null}
          </div>
          <div className="text-right drop-shadow">
            <div className="text-[9px] font-semibold uppercase tracking-wide" style={{ color: c.label }}>
              {design.header.label}
            </div>
            <div className="text-[19px] font-medium leading-tight">{fill(design.header.value, ctx)}</div>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 px-4 pb-3.5">
          <div className="w-full drop-shadow">
            {title ? (
              title.label ? (
                <>
                  <div className="text-[9px] font-semibold uppercase tracking-wide" style={{ color: c.label }}>
                    {title.label}
                  </div>
                  <div className="truncate text-[17px]">{fill(title.value, ctx)}</div>
                </>
              ) : (
                <div className="truncate text-[24px] font-bold leading-tight">{fill(title.value, ctx)}</div>
              )
            ) : null}
            {rest.map((f, i) => (
              <div key={i} className="mt-1">
                <span className="text-[9px] font-semibold uppercase tracking-wide" style={{ color: c.label }}>
                  {f.label}{' '}
                </span>
                <span className="text-[14px]">{fill(f.value, ctx)}</span>
              </div>
            ))}
            {design.footer.value ? <div className="mt-1 truncate text-[12px] opacity-90">{fill(design.footer.value, ctx)}</div> : null}
          </div>
          <div className="rounded-xl bg-white p-1.5">
            <Barcode kind={design.barcode} size={80} />
          </div>
        </div>
        <Info className="absolute bottom-3 right-3 h-4 w-4 opacity-70" style={{ color: c.text }} />
      </div>
      {design.actions.length ? (
        <div className="mt-2.5 space-y-2">
          {design.actions.map((a, i) => {
            const meta = ACTIONS.find((x) => x.type === a.type);
            return (
              <div key={i} className="flex items-center gap-3 rounded-2xl bg-[#1C1C1E] px-3.5 py-3 text-white">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: a.type === 'membershipBenefits' ? '#FF9F0A' : '#0A84FF' }}>
                  {a.type === 'membershipBenefits' ? <Gift className="h-4 w-4" /> : <IdCard className="h-4 w-4" />}
                </span>
                <span className="text-[14px] font-medium">{meta?.label}</span>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/** What iPhones on iOS 26 and older get: the classic generic layout. */
export function AppleClassic({ design, ctx }: { design: CardDesign; ctx: PassCtx }) {
  const c = design.colours;
  return (
    <div className="relative flex flex-col overflow-hidden shadow-2xl" style={{ width: W, minHeight: 400, borderRadius: 14, background: c.bg, color: c.text }}>
      <div className="flex h-[52px] items-center gap-2 px-3">
        <Logo url={design.logoUrl} h={30} />
        <div className="min-w-0 flex-1 truncate text-[15px] font-semibold">{design.logoText}</div>
        <div className="text-right">
          <div className="text-[9px] font-semibold uppercase tracking-wide" style={{ color: c.label }}>
            {design.header.label}
          </div>
          <div className="text-[19px] leading-tight">{fill(design.header.value, ctx)}</div>
        </div>
      </div>
      <div className="flex items-start gap-3 px-3 pt-3">
        <div className="min-w-0 flex-1">
          {design.primary.map((f, i) => (
            <div key={i} className="mb-2">
              {f.label ? (
                <div className="text-[9px] font-semibold uppercase tracking-wide" style={{ color: c.label }}>
                  {f.label}
                </div>
              ) : null}
              <div className={cn('truncate', i === 0 ? 'text-[26px] font-light' : 'text-[15px]')}>{fill(f.value, ctx)}</div>
            </div>
          ))}
        </div>
        <div className="h-[84px] w-[84px] shrink-0 overflow-hidden rounded-lg">
          <Scaled width={ART_W} height={ART_W}>
            <div style={{ transform: `translateY(-${HERO_BAND.y}px)` }}>
              <Art design={design} ctx={ctx} />
            </div>
          </Scaled>
        </div>
      </div>
      {design.footer.value ? <div className="px-3 pt-1 text-[13px] opacity-80">{fill(design.footer.value, ctx)}</div> : null}
      <div className="flex flex-1 flex-col items-center justify-end px-3 pb-4 pt-5">
        <div className="flex flex-col items-center rounded-lg bg-white p-2.5">
          <Barcode kind={design.barcode} size={112} />
          <div className="mt-1 text-[10px] text-neutral-700">{FAKE_ID}</div>
        </div>
      </div>
    </div>
  );
}

export function GooglePass({ design, ctx }: { design: CardDesign; ctx: PassCtx }) {
  const bg = design.colours.bg;
  const ink = textOn(bg);
  const label = design.header.label.charAt(0) + design.header.label.slice(1).toLowerCase();
  return (
    <div className="flex flex-col overflow-hidden shadow-2xl" style={{ width: W, borderRadius: 22, background: bg, color: ink }}>
      <div className="px-4 pb-4 pt-4">
        <div className="flex items-center gap-2.5">
          {design.logoUrl ? <Logo url={design.logoUrl} h={30} round /> : <div className="h-[30px] w-[30px] rounded-full bg-white/30" />}
          <div className="min-w-0 truncate text-[13px] font-medium">{design.logoText}</div>
        </div>
        <div className="mt-3 truncate text-[21px] leading-tight">{fill(design.primary[0]?.value ?? '', ctx)}</div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <div className="truncate text-[11px] opacity-75">{label}</div>
            <div className="text-[16px] font-medium">{fill(design.header.value, ctx)}</div>
          </div>
          {design.footer.value ? (
            <div className="min-w-0">
              <div className="truncate text-[11px] opacity-75">Next</div>
              <div className="truncate text-[16px] font-medium">{fill(design.footer.value, ctx).replace(/^Next:\s*/i, '')}</div>
            </div>
          ) : null}
        </div>
        <div className="mt-4 flex justify-center">
          <div className="flex flex-col items-center rounded-xl bg-white p-3">
            <Barcode kind={design.barcode} size={120} />
            <div className="mt-1 text-[10px] text-neutral-700">{FAKE_ID}</div>
          </div>
        </div>
      </div>
      <div style={{ width: '100%', aspectRatio: `${HERO_W} / ${HERO_H}`, overflow: 'hidden', position: 'relative' }}>
        <div style={{ position: 'absolute', inset: 0 }}>
          <Scaled width={ART_W} height={HERO_BAND.h}>
            <div style={{ transform: `translateY(-${HERO_BAND.y}px)` }}>
              <Art design={design} ctx={ctx} />
            </div>
          </Scaled>
        </div>
      </div>
    </div>
  );
}

export function Phone({ kind, children }: { kind: 'apple' | 'google'; children: ReactNode }) {
  return (
    <div className="rounded-[2.7rem] bg-neutral-900 p-[10px] shadow-2xl ring-1 ring-black/40">
      <div className={cn('flex h-[690px] w-[340px] flex-col overflow-hidden rounded-[2.2rem]', kind === 'apple' ? 'bg-black' : 'bg-[#f1f3f4]')}>
        <div className={cn('flex h-11 shrink-0 items-center justify-between px-6 text-[13px] font-semibold', kind === 'apple' ? 'text-white' : 'text-neutral-800')}>
          <span>9:41</span>
          {kind === 'apple' ? <span className="h-6 w-24 rounded-full bg-neutral-800" /> : <span className="h-3 w-3 rounded-full bg-neutral-800" />}
          <span>100%</span>
        </div>
        <div className="no-scrollbar flex flex-1 justify-center overflow-y-auto px-[10px] pb-4 pt-2">{children}</div>
      </div>
    </div>
  );
}

const PHONE_W = 360;
const PHONE_H = 710;
type View = 'ios27' | 'classic' | 'google';
const VIEWS: { id: View; label: string }[] = [
  { id: 'ios27', label: 'iPhone' },
  { id: 'classic', label: 'Older iPhone' },
  { id: 'google', label: 'Android' },
];

/** One or two phones depending on room, with a switch for the rest. */
export function PhonePreviews({ design, ctx, className, dark }: { design: CardDesign; ctx: PassCtx; className?: string; dark?: boolean }) {
  const [ref, w] = useBoxWidth<HTMLDivElement>();
  const [one, setOne] = useState<View>('ios27');
  const two = w >= PHONE_W * 2 * 0.62 + 24;
  const shown: View[] = two ? (one === 'classic' ? ['classic', 'google'] : ['ios27', 'google']) : [one];
  const per = two ? (w - 24) / 2 : w;
  const scale = Math.min(1, per / PHONE_W);

  return (
    <div ref={ref} className={cn('w-full', className)}>
      {w > 0 ? (
        <div className={cn('mx-auto mb-4 flex w-fit rounded-full p-1', dark ? 'bg-white/10' : 'bg-black/5')}>
          {VIEWS.filter((v) => !two || v.id !== 'google').map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setOne(v.id)}
              className={cn(
                'rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
                (two ? shown.includes(v.id) : one === v.id) ? (dark ? 'bg-white text-ink shadow' : 'bg-white shadow') : dark ? 'text-white/60' : 'text-neutral-500',
              )}
            >
              {two && v.id === 'ios27' ? 'iPhone (iOS 27)' : v.label}
            </button>
          ))}
        </div>
      ) : null}
      {w > 0 ? (
        <div className="flex justify-center gap-6">
          {shown.map((k) => (
            <div key={k} className="flex flex-col items-center">
              <div style={{ width: PHONE_W * scale, height: PHONE_H * scale, overflow: 'hidden' }}>
                <div style={{ width: PHONE_W, height: PHONE_H, transform: `scale(${scale})`, transformOrigin: '0 0' }}>
                  <Phone kind={k === 'google' ? 'google' : 'apple'}>
                    {k === 'ios27' ? <ApplePoster design={design} ctx={ctx} /> : k === 'classic' ? <AppleClassic design={design} ctx={ctx} /> : <GooglePass design={design} ctx={ctx} />}
                  </Phone>
                </div>
              </div>
              <p className={cn('mt-2 text-xs', dark ? 'text-white/50' : 'text-neutral-500')}>
                {k === 'ios27' ? 'Apple Wallet · iOS 27' : k === 'classic' ? 'Apple Wallet · iOS 26 and older' : 'Google Wallet'}
              </p>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
