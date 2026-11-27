/**
 * The side panels of the card designer: Looks · Artwork · Card · Preview.
 */
import { useRef, useState, type ReactNode } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  Copy,
  ImageIcon,
  ImagePlus,
  Italic,
  Plus,
  Square,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button, Input, Segmented, Textarea } from '@/components/ui';
import { Sheet, Slider } from '@/components/kit';
import { cn } from '@/lib/utils';
import { isHex, textOn } from '@/lib/colour';
import { api } from '@/lib/api';
import { ACTIONS, FONTS, ICONS, LOOKS, TOKENS, uid, type ArtEl, type CardDesign, type LookBrand, type PassCtx } from '@/lib/pass';
import { FitWidth, PassIcon } from './Art';
import { ApplePoster, PhonePreviews } from './Previews';

export type Update = (fn: (d: CardDesign) => CardDesign, coalesceKey?: string) => void;

/* ───────────────────────────── small bits ───────────────────────────── */

function Group({ title, hint, children, right }: { title: string; hint?: string; children: ReactNode; right?: ReactNode }) {
  return (
    <section className="space-y-3 border-b border-black/[0.06] pb-5 last:border-b-0">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          {hint ? <p className="text-xs text-neutral-500">{hint}</p> : null}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

export function ColourInput({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <label className="relative h-10 w-10 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-black/10 shadow-sm" style={{ background: value }}>
        <input type="color" aria-label={label} value={isHex(value) ? value.toLowerCase() : '#000000'} onChange={(e) => onChange(e.target.value.toUpperCase())} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
      </label>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold">{label}</div>
        <div className="font-mono text-[11px] uppercase text-neutral-500">{value}</div>
      </div>
    </div>
  );
}

function NumberSlider({ label, value, min, max, step = 1, onChange, suffix }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; suffix?: string }) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-xs">
        <span className="font-semibold text-neutral-600">{label}</span>
        <span className="tabular-nums text-neutral-500">
          {value}
          {suffix}
        </span>
      </div>
      <Slider value={value} min={min} max={max} step={step} onChange={onChange} />
    </div>
  );
}

function TokenChips({ onPick, art }: { onPick: (t: string) => void; art?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {TOKENS.filter((t) => !art || t.token !== '{name}').map((t) => (
        <button key={t.token} type="button" onClick={() => onPick(t.token)} className="rounded-full border border-black/10 bg-white px-2.5 py-1 text-[11px] font-semibold hover:bg-black/[0.03]">
          + {t.label}
        </button>
      ))}
    </div>
  );
}

/* ───────────────────────────── photo picker ───────────────────────────── */

export function PhotoPicker({ open, onClose, photos, businessId, onPick }: { open: boolean; onClose: () => void; photos: string[]; businessId: string; onPick: (url: string) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const upload = async (f: File | undefined) => {
    if (!f) return;
    if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) return toast.error('Use a PNG, JPG or WebP picture');
    if (f.size > 8 * 1024 * 1024) return toast.error('That picture is over 8MB');
    setBusy(true);
    try {
      const url = await api.upload(`b/${businessId}/pic-${Date.now()}.${f.name.split('.').pop() || 'jpg'}`, f, f.type);
      onPick(url);
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet open={open} onClose={onClose} title="Pick a photo" description="Your photos, or upload a new one." wide>
      <div className="space-y-3">
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => void upload(e.target.files?.[0])} />
        <Button variant="outline" className="w-full" onClick={() => fileRef.current?.click()} loading={busy} icon={<Upload className="h-4 w-4" />}>
          Upload a photo
        </Button>
        {photos.length ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {photos.slice(0, 48).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => {
                  onPick(u);
                  onClose();
                }}
                className="aspect-square overflow-hidden rounded-xl border border-black/10 bg-neutral-100 hover:ring-2 hover:ring-brand"
              >
                <img src={u} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        ) : (
          <p className="py-6 text-center text-sm text-neutral-500">No photos yet — upload one above.</p>
        )}
      </div>
    </Sheet>
  );
}

/* ───────────────────────────── Looks ───────────────────────────── */

export function LooksPanel({ design, ctx, brand, onApply }: { design: CardDesign; ctx: PassCtx; brand: LookBrand; onApply: (lookId: string) => void }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold">Start from a look</h2>
        <p className="text-sm text-neutral-500">Made with your logo, colours and photos. Pick one, then change anything.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {LOOKS.filter((l) => l.id !== 'photo' || brand.photo).map((l) => {
          const built = { ...design, ...l.build(brand, ctx) };
          const active = design.lookId === l.id;
          return (
            <button key={l.id} type="button" onClick={() => onApply(l.id)} className={cn('rounded-2xl p-1.5 text-left transition hover:bg-black/[0.03]', active && 'bg-brand-soft ring-2 ring-brand')}>
              <FitWidth width={320} className="pointer-events-none">
                <ApplePoster design={built} ctx={ctx} />
              </FitWidth>
              <div className="px-1 pb-1 pt-2">
                <div className="text-sm font-semibold">{l.name}</div>
                <div className="text-xs text-neutral-500">{l.hint}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ───────────────────────────── Artwork ───────────────────────────── */

function elLabel(el: ArtEl): string {
  if (el.kind === 'text') return el.text.replace(/\s+/g, ' ').trim().slice(0, 28) || 'Words';
  if (el.kind === 'image') return 'Photo';
  if (el.kind === 'shape') return el.radius >= 999 ? 'Circle' : el.fade && el.fade !== 'none' ? 'Fade' : 'Shape';
  return el.look === 'bar' ? 'Their progress (bar)' : 'Their stamps';
}

function ElIcon({ el }: { el: ArtEl }) {
  const c = 'h-4 w-4';
  if (el.kind === 'text') return <Type className={c} />;
  if (el.kind === 'image') return <ImageIcon className={c} />;
  if (el.kind === 'shape') return <Square className={c} />;
  return <PassIcon icon={el.icon} className={c} />;
}

export function ArtPanel({
  design,
  ctx,
  update,
  selectedId,
  setSelectedId,
  photos,
  businessId,
}: {
  design: CardDesign;
  ctx: PassCtx;
  update: Update;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  photos: string[];
  businessId: string;
}) {
  const [picker, setPicker] = useState<null | 'add' | 'bg' | 'swap'>(null);
  const els = design.art.elements;
  const selected = els.find((e) => e.id === selectedId) ?? null;
  const ink = isHex(design.art.bg) ? textOn(design.art.bg) : '#FFFFFF';

  const add = (el: ArtEl) => {
    update((d) => ({ ...d, art: { ...d.art, elements: [...d.art.elements, el] } }));
    setSelectedId(el.id);
  };
  const patch = (id: string, p: Partial<ArtEl>, key?: string) =>
    update((d) => ({ ...d, art: { ...d.art, elements: d.art.elements.map((e) => (e.id === id ? ({ ...e, ...p } as ArtEl) : e)) } }), key);
  const remove = (id: string) => {
    update((d) => ({ ...d, art: { ...d.art, elements: d.art.elements.filter((e) => e.id !== id) } }));
    setSelectedId(null);
  };
  const shift = (id: string, dir: 1 | -1) =>
    update((d) => {
      const list = [...d.art.elements];
      const i = list.findIndex((e) => e.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= list.length) return d;
      [list[i], list[j]] = [list[j], list[i]];
      return { ...d, art: { ...d.art, elements: list } };
    });

  const onPick = (url: string) => {
    if (picker === 'bg') update((d) => ({ ...d, art: { ...d.art, bgImage: url } }));
    else if (picker === 'swap' && selected?.kind === 'image') patch(selected.id, { url });
    else add({ id: uid(), kind: 'image', x: 287, y: 290, w: 500, h: 500, rotation: 0, url, fit: 'cover', radius: 40, opacity: 1 });
  };

  return (
    <div className="space-y-5">
      {selected ? (
        <ElementEditor
          key={selected.id}
          el={selected}
          ctx={ctx}
          patch={(p, key) => patch(selected.id, p, key)}
          onDone={() => setSelectedId(null)}
          onDelete={() => remove(selected.id)}
          onDuplicate={() => add({ ...selected, id: uid(), x: selected.x + 40, y: selected.y + 40 })}
          onForward={() => shift(selected.id, 1)}
          onBack={() => shift(selected.id, -1)}
          onSwapPhoto={() => setPicker('swap')}
        />
      ) : (
        <>
          <div>
            <h2 className="text-lg font-bold">Design your card</h2>
            <p className="text-sm text-neutral-500">The whole card is your canvas on iPhones with iOS 27. Add anything, drag it where you want it, tap it to change it.</p>
          </div>

          <Group title="Add">
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" className="justify-start" icon={<Type className="h-4 w-4" />} onClick={() => add({ id: uid(), kind: 'text', x: 187, y: 420, w: 700, h: 140, rotation: 0, text: 'Your words', font: 'Montserrat', size: 96, color: ink, weight: 900, align: 'center' })}>
                Words
              </Button>
              <Button variant="outline" className="justify-start" icon={<ImagePlus className="h-4 w-4" />} onClick={() => setPicker('add')}>
                Photo
              </Button>
              <Button variant="outline" className="justify-start" icon={<Square className="h-4 w-4" />} onClick={() => add({ id: uid(), kind: 'shape', x: 287, y: 340, w: 500, h: 360, rotation: 0, color: design.colours.label, radius: 48, opacity: 1, fade: 'none' })}>
                Shape
              </Button>
              <Button
                variant="outline"
                className="justify-start"
                icon={<PassIcon icon="star" className="h-4 w-4" />}
                onClick={() => add({ id: uid(), kind: 'progress', x: 72, y: 600, w: 930, h: 170, rotation: 0, look: ctx.type === 'stamps' && ctx.goal <= 12 ? 'icons' : 'bar', icon: 'star', filled: design.colours.label, empty: '#E5E7EB' })}
              >
                Their progress
              </Button>
            </div>
            <p className="text-xs text-neutral-500">
              <b className="text-ink">Their progress</b> is different for every customer — it fills up on their own card each time they visit.
            </p>
          </Group>

          <Group title="Background">
            <ColourInput label="Background colour" value={design.art.bg} onChange={(v) => update((d) => ({ ...d, art: { ...d.art, bg: v } }), 'art-bg')} />
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" icon={<ImageIcon className="h-4 w-4" />} onClick={() => setPicker('bg')}>
                {design.art.bgImage ? 'Change photo' : 'Use a photo'}
              </Button>
              {design.art.bgImage ? (
                <Button variant="ghost" icon={<X className="h-4 w-4" />} onClick={() => update((d) => ({ ...d, art: { ...d.art, bgImage: null } }))}>
                  Remove
                </Button>
              ) : null}
            </div>
          </Group>

          <Group title="Everything on your card" hint="Top of the list sits on top.">
            {els.length ? (
              <div className="divide-y divide-black/[0.06] rounded-2xl border border-black/[0.08]">
                {[...els].reverse().map((el, i) => (
                  <div key={el.id} className="flex items-center gap-1.5 px-2 py-1.5">
                    <button type="button" onClick={() => setSelectedId(el.id)} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1.5 py-1.5 text-left hover:bg-black/[0.03]">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-black/[0.05]">
                        <ElIcon el={el} />
                      </span>
                      <span className="truncate text-sm">{elLabel(el)}</span>
                    </button>
                    <button type="button" disabled={i === 0} onClick={() => shift(el.id, 1)} aria-label="Bring forward" className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-black/5 disabled:opacity-30">
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button type="button" disabled={i === els.length - 1} onClick={() => shift(el.id, -1)} aria-label="Send back" className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-black/5 disabled:opacity-30">
                      <ArrowDown className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-neutral-500">Nothing yet — add some words or a photo above.</p>
            )}
          </Group>
        </>
      )}
      <PhotoPicker open={picker !== null} onClose={() => setPicker(null)} photos={photos} businessId={businessId} onPick={onPick} />
    </div>
  );
}

function ElementEditor({
  el,
  ctx,
  patch,
  onDone,
  onDelete,
  onDuplicate,
  onForward,
  onBack,
  onSwapPhoto,
}: {
  el: ArtEl;
  ctx: PassCtx;
  patch: (p: Partial<ArtEl>, key?: string) => void;
  onDone: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onForward: () => void;
  onBack: () => void;
  onSwapPhoto: () => void;
}) {
  const k = (n: string) => `${el.id}:${n}`;
  const radiusOpts = [
    { id: 0, label: 'Square' },
    { id: 40, label: 'Rounded' },
    { id: 999, label: 'Circle' },
  ];
  const radiusVal = (r: number) => (r >= 999 ? 999 : r > 0 ? 40 : 0);
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold">{elLabel(el)}</h2>
          <p className="text-xs text-neutral-500">Drag it on the card to move it · corner handle to resize</p>
        </div>
        <Button size="sm" variant="dark" className="rounded-full" onClick={onDone}>
          Done
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" icon={<Copy className="h-3.5 w-3.5" />} onClick={onDuplicate}>
          Copy
        </Button>
        <Button variant="outline" size="sm" icon={<ArrowUp className="h-3.5 w-3.5" />} onClick={onForward}>
          Forward
        </Button>
        <Button variant="outline" size="sm" icon={<ArrowDown className="h-3.5 w-3.5" />} onClick={onBack}>
          Back
        </Button>
        <Button variant="danger" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={onDelete}>
          Delete
        </Button>
      </div>

      {el.kind === 'text' ? (
        <>
          <Group title="Words" hint="Fill-ins change for each customer.">
            <Textarea value={el.text} rows={3} onChange={(e) => patch({ text: e.target.value }, k('text'))} />
            <TokenChips art onPick={(t) => patch({ text: `${el.text}${el.text && !el.text.endsWith(' ') ? ' ' : ''}${t}` })} />
          </Group>
          <Group title="Style">
            <div className="grid grid-cols-2 gap-1.5">
              {FONTS.map((f) => (
                <button key={f} type="button" onClick={() => patch({ font: f })} className={cn('truncate rounded-xl border px-2.5 py-2 text-left text-sm', el.font === f ? 'border-brand bg-brand-soft' : 'border-black/10 hover:bg-black/[0.03]')} style={{ fontFamily: `'${f}', sans-serif` }}>
                  {f}
                </button>
              ))}
            </div>
            <NumberSlider label="Size" value={el.size} min={20} max={360} onChange={(v) => patch({ size: v, h: Math.max(el.h, Math.round(v * 1.2)) }, k('size'))} />
            <ColourInput label="Colour" value={el.color} onChange={(v) => patch({ color: v }, k('color'))} />
            <div className="grid grid-cols-2 gap-2">
              <Segmented
                value={el.align}
                onChange={(v) => patch({ align: v })}
                options={[
                  { id: 'left', label: <AlignLeft className="h-4 w-4" />, aria: 'Left' },
                  { id: 'center', label: <AlignCenter className="h-4 w-4" />, aria: 'Centre' },
                  { id: 'right', label: <AlignRight className="h-4 w-4" />, aria: 'Right' },
                ]}
              />
              <div className="flex gap-1 rounded-xl bg-black/[0.05] p-1">
                <button type="button" aria-label="Bold" onClick={() => patch({ weight: el.weight === 900 ? 500 : 900 })} className={cn('flex h-9 flex-1 items-center justify-center rounded-lg', el.weight === 900 && 'bg-white shadow')}>
                  <Bold className="h-4 w-4" />
                </button>
                <button type="button" aria-label="Italic" onClick={() => patch({ italic: !el.italic })} className={cn('flex h-9 flex-1 items-center justify-center rounded-lg', el.italic && 'bg-white shadow')}>
                  <Italic className="h-4 w-4" />
                </button>
                <button type="button" aria-label="Shadow" onClick={() => patch({ shadow: !el.shadow })} className={cn('flex h-9 flex-1 items-center justify-center rounded-lg text-xs font-bold', el.shadow && 'bg-white shadow')}>
                  S
                </button>
              </div>
            </div>
          </Group>
        </>
      ) : null}

      {el.kind === 'image' ? (
        <Group title="Photo">
          <div className="flex items-center gap-3">
            <img src={el.url} alt="" className="h-16 w-16 rounded-xl border object-cover" />
            <Button variant="outline" icon={<ImageIcon className="h-4 w-4" />} onClick={onSwapPhoto}>
              Change photo
            </Button>
          </div>
          <Segmented value={el.fit} onChange={(v) => patch({ fit: v })} options={[{ id: 'cover', label: 'Fill the box' }, { id: 'contain', label: 'Show it all' }]} />
          <Segmented value={radiusVal(el.radius)} onChange={(v) => patch({ radius: v, ...(v === 999 ? { h: el.w } : {}) })} options={radiusOpts} />
          <NumberSlider label="See-through" value={Math.round((1 - el.opacity) * 100)} min={0} max={90} suffix="%" onChange={(v) => patch({ opacity: 1 - v / 100 }, k('op'))} />
        </Group>
      ) : null}

      {el.kind === 'shape' ? (
        <Group title="Shape">
          <ColourInput label="Colour" value={el.color} onChange={(v) => patch({ color: v }, k('color'))} />
          <Segmented value={radiusVal(el.radius)} onChange={(v) => patch({ radius: v, ...(v === 999 ? { h: el.w } : {}) })} options={radiusOpts} />
          <Segmented
            value={el.fade ?? 'none'}
            onChange={(v) => patch({ fade: v })}
            options={[
              { id: 'none', label: 'Solid' },
              { id: 'down', label: 'Fade in ↓' },
              { id: 'up', label: 'Fade in ↑' },
            ]}
          />
          <NumberSlider label="See-through" value={Math.round((1 - el.opacity) * 100)} min={0} max={95} suffix="%" onChange={(v) => patch({ opacity: 1 - v / 100 }, k('op'))} />
        </Group>
      ) : null}

      {el.kind === 'progress' ? (
        <Group title="Their progress" hint={ctx.type === 'stamps' ? `Shows ${ctx.goal} stamps, filled in as they collect them.` : `Fills up as they head towards ${ctx.goal} points.`}>
          <Segmented value={el.look} onChange={(v) => patch({ look: v })} options={[{ id: 'icons', label: 'Stamps' }, { id: 'bar', label: 'Bar' }]} />
          {el.look === 'icons' ? (
            <div className="grid grid-cols-6 gap-1.5">
              {ICONS.map((i) => (
                <button key={i.id} type="button" title={i.label} aria-label={i.label} onClick={() => patch({ icon: i.id })} className={cn('flex aspect-square items-center justify-center rounded-xl border', el.icon === i.id ? 'border-brand bg-brand-soft' : 'border-black/10 hover:bg-black/[0.03]')}>
                  <PassIcon icon={i.id} className="h-5 w-5" />
                </button>
              ))}
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-3">
            <ColourInput label="Done" value={el.filled} onChange={(v) => patch({ filled: v }, k('filled'))} />
            <ColourInput label="To go" value={el.empty} onChange={(v) => patch({ empty: v }, k('empty'))} />
          </div>
        </Group>
      ) : null}

      <Group title="Tilt">
        <NumberSlider label="Rotate" value={el.rotation} min={-30} max={30} suffix="°" onChange={(v) => patch({ rotation: v }, k('rot'))} />
      </Group>
    </div>
  );
}

/* ───────────────────────────── Card ───────────────────────────── */

export function CardPanel({ design, update, shopLogo, businessId }: { design: CardDesign; update: Update; shopLogo: string | null; businessId: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof CardDesign>(key: K, v: CardDesign[K], ck?: string) => update((d) => ({ ...d, [key]: v }), ck);

  const uploadLogo = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    try {
      set('logoUrl', await api.upload(`b/${businessId}/logo-${Date.now()}.${f.name.split('.').pop() || 'png'}`, f, f.type));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const field = (label: string, value: { label: string; value: string }, onChange: (v: { label: string; value: string }) => void, key: string, noLabel?: string) => (
    <div className="space-y-2 rounded-2xl border border-black/[0.08] p-3">
      <div className="text-xs font-semibold text-neutral-600">{label}</div>
      <div className="grid grid-cols-[1fr_1.4fr] gap-2">
        <Input value={value.label} maxLength={18} placeholder={noLabel ?? 'Label'} onChange={(e) => onChange({ ...value, label: e.target.value })} className="h-10" />
        <Input value={value.value} maxLength={40} placeholder="What it says" onChange={(e) => onChange({ ...value, value: e.target.value })} className="h-10" />
      </div>
      <TokenChips onPick={(t) => onChange({ ...value, value: t })} />
      <span className="sr-only">{key}</span>
    </div>
  );

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold">The card</h2>
        <p className="text-sm text-neutral-500">Apple and Google draw these parts themselves — you choose what they say.</p>
      </div>

      <Group title="Logo" hint="Shown at the top of the card. See-through backgrounds look best.">
        <div className="flex items-center gap-3">
          <div className="flex h-16 w-28 items-center justify-center rounded-2xl border border-black/10 p-2" style={{ background: design.colours.bg }}>
            {design.logoUrl ? <img src={design.logoUrl} alt="" className="max-h-full max-w-full object-contain" /> : <span className="text-xs" style={{ color: design.colours.text }}>No logo</span>}
          </div>
          <div className="flex flex-1 flex-wrap gap-2">
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => void uploadLogo(e.target.files?.[0])} />
            <Button variant="outline" size="sm" loading={busy} icon={<Upload className="h-3.5 w-3.5" />} onClick={() => fileRef.current?.click()}>
              Upload
            </Button>
            {shopLogo && design.logoUrl !== shopLogo ? (
              <Button variant="outline" size="sm" onClick={() => set('logoUrl', shopLogo)}>
                Use my logo
              </Button>
            ) : null}
            {design.logoUrl ? (
              <Button variant="ghost" size="sm" onClick={() => set('logoUrl', null)}>
                No logo
              </Button>
            ) : null}
          </div>
        </div>
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-neutral-600">Name (shown when there’s no logo, and on Android)</span>
          <Input value={design.logoText} maxLength={30} onChange={(e) => set('logoText', e.target.value, 'logoText')} className="h-11" />
        </label>
      </Group>

      <Group title="Colours" hint="For the words Wallet puts on your card, and the card on older phones.">
        <ColourInput label="Card colour" value={design.colours.bg} onChange={(v) => update((d) => ({ ...d, colours: { ...d.colours, bg: v } }), 'c-bg')} />
        <ColourInput label="Words" value={design.colours.text} onChange={(v) => update((d) => ({ ...d, colours: { ...d.colours, text: v } }), 'c-text')} />
        <ColourInput label="Small labels" value={design.colours.label} onChange={(v) => update((d) => ({ ...d, colours: { ...d.colours, label: v } }), 'c-label')} />
      </Group>

      <Group title="What the card says">
        {field('Top right — their balance', design.header, (v) => set('header', v, 'header'), 'h')}
        {field('Big title', design.primary[0] ?? { label: '', value: '' }, (v) => set('primary', [v, ...design.primary.slice(1)], 'p0'), 'p', 'No label = big title')}
        {field('Footer', design.footer, (v) => set('footer', v, 'footer'), 'f', 'Optional')}
      </Group>

      <Group title="Buttons under the card" hint="New in iOS 27: up to two buttons right under the card. Apple picks the icon and wording.">
        {design.actions.map((a, i) => (
          <div key={i} className="space-y-2 rounded-2xl border border-black/[0.08] p-3">
            <div className="flex items-center gap-2">
              <Segmented
                className="flex-1"
                value={a.type}
                onChange={(t) => update((d) => ({ ...d, actions: d.actions.map((x, j) => (j === i ? { ...x, type: t } : x)) }))}
                options={ACTIONS.map((x) => ({ id: x.type, label: x.label }))}
              />
              <button type="button" aria-label="Remove" onClick={() => update((d) => ({ ...d, actions: d.actions.filter((_, j) => j !== i) }))} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-black/5">
                <X className="h-4 w-4" />
              </button>
            </div>
            <Input value={a.url} placeholder="https://… where it goes" onChange={(e) => update((d) => ({ ...d, actions: d.actions.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) }), `act-${i}`)} className="h-10" inputMode="url" />
          </div>
        ))}
        {design.actions.length < 2 ? (
          <Button variant="outline" size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => update((d) => ({ ...d, actions: [...d.actions, { type: d.actions[0]?.type === 'membershipBenefits' ? 'viewMembership' : 'membershipBenefits', url: '' }] }))}>
            Add a button
          </Button>
        ) : null}
      </Group>

      <Group
        title="Back of the card"
        hint="Tap the (i) on iPhone, or the card on Android."
        right={
          design.backFields.length < 8 ? (
            <Button variant="ghost" size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => update((d) => ({ ...d, backFields: [...d.backFields, { label: '', value: '' }] }))}>
              Add
            </Button>
          ) : null
        }
      >
        {design.backFields.map((f, i) => (
          <div key={i} className="space-y-2 rounded-2xl border border-black/[0.08] p-3">
            <div className="flex gap-2">
              <Input value={f.label} maxLength={30} placeholder="Heading, e.g. Opening hours" onChange={(e) => update((d) => ({ ...d, backFields: d.backFields.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) }), `b${i}l`)} className="h-10" />
              <button type="button" aria-label="Remove" onClick={() => update((d) => ({ ...d, backFields: d.backFields.filter((_, j) => j !== i) }))} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg hover:bg-black/5">
                <X className="h-4 w-4" />
              </button>
            </div>
            <Textarea value={f.value} rows={2} maxLength={400} placeholder="Words, a phone number or a link" onChange={(e) => update((d) => ({ ...d, backFields: d.backFields.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) }), `b${i}v`)} />
          </div>
        ))}
      </Group>

      <Group title="Code at the till" hint="Staff scan this to find the customer.">
        <Segmented value={design.barcode} onChange={(v) => set('barcode', v)} options={[{ id: 'qr', label: 'QR code' }, { id: 'code128', label: 'Barcode' }]} />
      </Group>
    </div>
  );
}

/* ───────────────────────────── Preview ───────────────────────────── */

export function PreviewPanel({ design, ctx, setSample }: { design: CardDesign; ctx: PassCtx; setSample: (n: number) => void }) {
  const unit = ctx.type === 'stamps' ? 'stamps' : 'points';
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold">See it as a customer</h2>
        <p className="text-sm text-neutral-500">Every customer gets their own card. It updates by itself every time they visit.</p>
      </div>
      <div className="rounded-2xl border border-black/[0.08] bg-white p-4">
        <NumberSlider label={`Show it with this many ${unit}`} value={ctx.balance} min={0} max={ctx.goal} step={ctx.type === 'stamps' ? 1 : Math.max(1, Math.round(ctx.goal / 20))} onChange={setSample} />
        <p className="mt-3 text-xs text-neutral-500">
          Reward: <b className="text-ink">{ctx.reward}</b> at {ctx.goal} {unit}.
        </p>
      </div>
      <PhonePreviews design={design} ctx={ctx} className="lg:hidden" />
      <ul className="space-y-2 text-sm">
        <li className="rounded-xl bg-black/[0.03] px-3 py-2">iPhones on iOS 27 show the full-picture card. Older iPhones get the classic card automatically.</li>
        <li className="rounded-xl bg-black/[0.03] px-3 py-2">When you publish, every card already on customers’ phones changes to the new design.</li>
      </ul>
    </div>
  );
}

