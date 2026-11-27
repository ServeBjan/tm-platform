/**
 * Draws a card's artwork at its real size (1074 × 1344, Apple's iOS 27 poster size). Used for the
 * editor canvas, the iPhone / Android previews and the published PNG, so all of them always match.
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Cake, Check, Coffee, CupSoda, Donut, Drumstick, Dumbbell, Fish, Gift, Heart, IceCreamCone, PawPrint, Pizza, Sandwich, Scissors, Star, type LucideIcon } from 'lucide-react';
import { textOn } from '@/lib/colour';
import { ART_H, ART_W, fill, progressShare, type ArtEl, type CardDesign, type PassCtx, type ProgressEl, type ProgressIcon, type TextEl } from '@/lib/pass';

const ICON: Record<ProgressIcon, LucideIcon> = {
  star: Star,
  heart: Heart,
  coffee: Coffee,
  pizza: Pizza,
  fish: Fish,
  cake: Cake,
  drink: CupSoda,
  sandwich: Sandwich,
  donut: Donut,
  icecream: IceCreamCone,
  chicken: Drumstick,
  gift: Gift,
  check: Check,
  scissors: Scissors,
  dumbbell: Dumbbell,
  paw: PawPrint,
};

// eslint-disable-next-line react-refresh/only-export-components
export function PassIcon({ icon, className, style }: { icon: ProgressIcon; className?: string; style?: React.CSSProperties }) {
  const I = ICON[icon] ?? Star;
  return <I className={className} style={style} />;
}

const isHex = (c: string) => /^#[0-9a-f]{6}$/i.test(c);
const inkOn = (c: string) => (isHex(c) ? textOn(c) : '#ffffff');

function bestGrid(n: number, w: number, h: number): { rows: number; cols: number; cell: number } {
  let best = { rows: 1, cols: n, cell: 0 };
  for (let rows = 1; rows <= 3; rows += 1) {
    const cols = Math.ceil(n / rows);
    const cell = Math.min(w / cols, h / rows);
    if (cell > best.cell + 0.5) best = { rows, cols, cell };
  }
  return best;
}

function Progress({ el, ctx }: { el: ProgressEl; ctx: PassCtx }) {
  const share = progressShare(ctx);
  if (el.look === 'bar') {
    const label = `${ctx.balance} / ${ctx.goal}`;
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center' }}>
        <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: el.h, background: el.empty, overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.max(share * 100, share > 0 ? (el.h / el.w) * 100 : 0)}%`, borderRadius: el.h, background: el.filled }} />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: "'Montserrat', sans-serif",
              fontWeight: 800,
              fontSize: el.h * 0.42,
              color: share > 0.55 ? inkOn(el.filled) : inkOn(el.empty),
            }}
          >
            {label}
          </div>
        </div>
      </div>
    );
  }
  const n = ctx.type === 'stamps' ? Math.max(1, Math.min(ctx.goal || 1, 20)) : 10;
  const done = ctx.type === 'stamps' ? Math.min(ctx.balance, n) : Math.round(share * 10);
  const { cols, cell } = bestGrid(n, el.w, el.h);
  const dot = cell * 0.86;
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center' }}>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, ${cell}px)`, gridAutoRows: `${cell}px` }}>
        {Array.from({ length: n }, (_, i) => {
          const on = i < done;
          const bg = on ? el.filled : el.empty;
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ width: dot, height: dot, borderRadius: '50%', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <PassIcon icon={el.icon} style={{ width: dot * 0.56, height: dot * 0.56, color: inkOn(bg), opacity: on ? 1 : 0.35, strokeWidth: 2.4 }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Words shrink to fit their box (never grow past the size the shop picked). */
function FitText({ el, text, box }: { el: TextEl; text: string; box: React.CSSProperties }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState(el.size);
  useLayoutEffect(() => {
    let live = true;
    const fit = () => {
      const span = ref.current;
      if (!span || !live) return;
      const fits = (px: number) => {
        span.style.fontSize = `${px}px`;
        return span.offsetHeight <= el.h + 1 && span.scrollWidth <= span.clientWidth + 1;
      };
      let best = el.size;
      if (!fits(el.size)) {
        let lo = Math.max(8, el.size * 0.25);
        let hi = el.size;
        best = lo;
        for (let i = 0; i < 9; i += 1) {
          const mid = (lo + hi) / 2;
          if (fits(mid)) {
            best = mid;
            lo = mid;
          } else hi = mid;
        }
      }
      span.style.fontSize = `${best}px`;
      setSize(Math.floor(best * 10) / 10);
    };
    fit();
    void document.fonts?.ready.then(fit);
    return () => {
      live = false;
    };
  }, [text, el.font, el.size, el.w, el.h, el.weight, el.italic]);

  return (
    <div
      style={{
        ...box,
        display: 'flex',
        alignItems: 'center',
        justifyContent: el.align === 'center' ? 'center' : el.align === 'right' ? 'flex-end' : 'flex-start',
        textAlign: el.align,
        fontFamily: `'${el.font}', sans-serif`,
        fontWeight: el.weight,
        fontStyle: el.italic ? 'italic' : undefined,
        lineHeight: 1.05,
        color: el.color,
        whiteSpace: 'pre-wrap',
        overflowWrap: 'break-word',
        textShadow: el.shadow ? '0 4px 18px rgba(0,0,0,0.45)' : undefined,
      }}
    >
      <span ref={ref} style={{ width: '100%', fontSize: size, display: 'block' }}>
        {text}
      </span>
    </div>
  );
}

export function BannerElement({ el, ctx }: { el: ArtEl; ctx: PassCtx }) {
  const box: React.CSSProperties = {
    position: 'absolute',
    left: el.x,
    top: el.y,
    width: el.w,
    height: el.h,
    transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
  };
  if (el.kind === 'text') return <FitText el={el} text={fill(el.text, { ...ctx, name: '' })} box={box} />;
  if (el.kind === 'image') {
    return (
      <div style={{ ...box, borderRadius: el.radius >= 999 ? '50%' : el.radius, overflow: 'hidden', opacity: el.opacity }}>
        {el.url ? (
          <img src={el.url} alt="" crossOrigin="anonymous" draggable={false} style={{ width: '100%', height: '100%', objectFit: el.fit, display: 'block' }} />
        ) : null}
      </div>
    );
  }
  if (el.kind === 'shape') {
    const fade = el.fade && el.fade !== 'none' ? `linear-gradient(${el.fade === 'down' ? 'to bottom' : 'to top'}, transparent, black 70%)` : undefined;
    return (
      <div
        style={{
          ...box,
          background: el.color,
          opacity: el.opacity,
          borderRadius: el.radius >= 999 ? '50%' : el.radius,
          WebkitMaskImage: fade,
          maskImage: fade,
        }}
      />
    );
  }
  return (
    <div style={box}>
      <Progress el={el} ctx={ctx} />
    </div>
  );
}

export function Art({ design, ctx }: { design: CardDesign; ctx: PassCtx }) {
  const b = design.art;
  return (
    <div style={{ position: 'relative', width: ART_W, height: ART_H, overflow: 'hidden', background: b.bg }}>
      {b.bgImage ? (
        <img src={b.bgImage} alt="" crossOrigin="anonymous" draggable={false} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : null}
      {b.elements.map((el) => (
        <BannerElement key={el.id} el={el} ctx={ctx} />
      ))}
    </div>
  );
}

/** Width of a box, kept up to date as the screen changes size. */
export function useBoxWidth<T extends HTMLElement>(): [React.RefObject<T>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(node);
    setW(node.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

/** Shows something drawn at a fixed size (e.g. the 1125px banner) scaled to fill its box's width. */
export function Scaled({ width, height, children, className }: { width: number; height: number; children: ReactNode; className?: string }) {
  const [ref, w] = useBoxWidth<HTMLDivElement>();
  const scale = w ? w / width : 0;
  return (
    <div ref={ref} className={className} style={{ position: 'relative', width: '100%', aspectRatio: `${width} / ${height}`, overflow: 'hidden' }}>
      {scale > 0 ? (
        <div style={{ position: 'absolute', left: 0, top: 0, width, height, transform: `scale(${scale})`, transformOrigin: '0 0' }}>{children}</div>
      ) : null}
    </div>
  );
}

/** Shows something laid out at a fixed width (e.g. a 320px wallet card) scaled to fit its box's width. */
export function FitWidth({ width, children, className }: { width: number; children: ReactNode; className?: string }) {
  const [ref, w] = useBoxWidth<HTMLDivElement>();
  const inner = useRef<HTMLDivElement>(null);
  const [h, setH] = useState(0);
  const scale = w ? Math.min(1, w / width) : 0;
  useLayoutEffect(() => {
    const n = inner.current;
    if (!n) return;
    const ro = new ResizeObserver(() => setH(n.offsetHeight));
    ro.observe(n);
    setH(n.offsetHeight);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className={className} style={{ width: '100%', height: h * scale || undefined }}>
      <div ref={inner} style={{ width, transform: `scale(${scale})`, transformOrigin: '0 0', visibility: scale ? 'visible' : 'hidden' }}>
        {children}
      </div>
    </div>
  );
}
