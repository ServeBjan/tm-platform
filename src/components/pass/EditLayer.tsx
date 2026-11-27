/**
 * Touch-friendly editing on top of the artwork: tap to pick, drag to move, corner handle
 * to resize. Snaps to the middle. Shows where Wallet draws its own parts. Fingers and mice.
 */
import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Maximize2, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ART_H as BANNER_H, ART_W as BANNER_W, ZONES, type ArtEl as BannerEl } from '@/lib/pass';

type Mode = 'move' | 'resize';

interface Drag {
  mode: Mode;
  id: string;
  startX: number;
  startY: number;
  orig: BannerEl;
  k: number;
  moved: boolean;
}

const SNAP = 12;

export function BannerEditLayer({
  elements,
  selectedId,
  onSelect,
  onChange,
  onCommit,
  onDelete,
  showZones = true,
}: {
  showZones?: boolean;
  elements: BannerEl[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onChange: (id: string, patch: Partial<BannerEl>) => void;
  onCommit: () => void;
  onDelete: (id: string) => void;
}) {
  const layerRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [guides, setGuides] = useState<{ v: boolean; h: boolean }>({ v: false, h: false });

  const begin = (e: ReactPointerEvent, el: BannerEl, mode: Mode) => {
    e.stopPropagation();
    e.preventDefault();
    const box = layerRef.current?.getBoundingClientRect();
    if (!box) return;
    onSelect(el.id);
    drag.current = { mode, id: el.id, startX: e.clientX, startY: e.clientY, orig: { ...el }, k: BANNER_W / box.width, moved: false };
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
  };

  const move = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = (e.clientX - d.startX) * d.k;
    const dy = (e.clientY - d.startY) * d.k;
    if (!d.moved) {
      if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
      d.moved = true;
      onCommit();
    }
    const o = d.orig;
    if (d.mode === 'move') {
      let x = Math.round(o.x + dx);
      let y = Math.round(o.y + dy);
      const cx = x + o.w / 2;
      const cy = y + o.h / 2;
      const v = Math.abs(cx - BANNER_W / 2) < SNAP;
      const h = Math.abs(cy - BANNER_H / 2) < SNAP;
      if (v) x = Math.round(BANNER_W / 2 - o.w / 2);
      if (h) y = Math.round(BANNER_H / 2 - o.h / 2);
      x = Math.max(-o.w + 40, Math.min(BANNER_W - 40, x));
      y = Math.max(-o.h + 30, Math.min(BANNER_H - 30, y));
      setGuides({ v, h });
      onChange(d.id, { x, y });
    } else {
      const w = Math.max(40, Math.round(o.w + dx));
      const keepShape = o.kind === 'text' || (o.kind === 'image' && o.radius >= 999) || (o.kind === 'shape' && o.radius >= 999);
      if (keepShape) {
        const s = w / o.w;
        const patch: Partial<BannerEl> = { w, h: Math.max(20, Math.round(o.h * s)) };
        if (o.kind === 'text') (patch as Partial<Extract<BannerEl, { kind: 'text' }>>).size = Math.max(12, Math.min(260, Math.round(o.size * s)));
        onChange(d.id, patch);
      } else {
        onChange(d.id, { w, h: Math.max(20, Math.round(o.h + dy)) });
      }
    }
  };

  const end = () => {
    drag.current = null;
    setGuides({ v: false, h: false });
  };

  const pct = (n: number, of: number) => `${(n / of) * 100}%`;

  return (
    <div
      ref={layerRef}
      className="absolute inset-0 touch-none select-none"
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerDown={() => onSelect(null)}
    >
      {/* Where Wallet draws its own parts */}
      {showZones
        ? [ZONES.top, ZONES.bottom].map((z) => (
            <div
              key={z.label}
              className="pointer-events-none absolute inset-x-0 flex items-center justify-center border-y border-dashed border-white/50 bg-white/[0.06]"
              style={{ top: pct(z.y, BANNER_H), height: pct(z.h, BANNER_H) }}
            >
              <span className="rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white/90 backdrop-blur">Wallet shows: {z.label}</span>
            </div>
          ))
        : null}
      {guides.v ? <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-pink-500" /> : null}
      {guides.h ? <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-pink-500" /> : null}

      {elements.map((el) => {
        const selected = el.id === selectedId;
        return (
          <div
            key={el.id}
            className="absolute"
            style={{
              left: pct(el.x, BANNER_W),
              top: pct(el.y, BANNER_H),
              width: pct(el.w, BANNER_W),
              height: pct(el.h, BANNER_H),
              transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
            }}
          >
            <button
              type="button"
              aria-label="Move"
              onPointerDown={(e) => begin(e, el, 'move')}
              className={cn(
                'absolute inset-0 cursor-move rounded-[3px] outline-none',
                selected ? 'ring-2 ring-sky-400' : 'hover:ring-1 hover:ring-white/70',
              )}
            />
            {selected ? (
              <>
                <button
                  type="button"
                  aria-label="Resize"
                  onPointerDown={(e) => begin(e, el, 'resize')}
                  className="absolute bottom-0 right-0 flex h-7 w-7 translate-x-1/2 translate-y-1/2 cursor-nwse-resize items-center justify-center rounded-full bg-sky-500 text-white shadow-lg"
                >
                  <Maximize2 className="h-3.5 w-3.5 rotate-90" />
                </button>
                <button
                  type="button"
                  aria-label="Delete"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onDelete(el.id);
                  }}
                  className="absolute right-0 top-0 flex h-7 w-7 -translate-y-1/2 translate-x-1/2 items-center justify-center rounded-full bg-rose-500 text-white shadow-lg"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
