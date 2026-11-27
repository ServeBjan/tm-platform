/**
 * A business's wallet card design.
 *
 * iOS 27 "Poster Generic": a full artwork image (358 × 448 pt, 1074 × 1344 px at @3x) fills the
 * card, and Wallet places the logo, a header field, primary fields, one footer field and the QR code
 * over it. Older iPhones get the same card as a classic "generic" pass. Google Wallet shows the
 * artwork's middle band as its hero image (1032 × 336).
 */
import { contrast, mix, normHex, textOn } from './colour';

export const ART_W = 1074;
export const ART_H = 1344;
export const HERO_W = 1032;
export const HERO_H = 336;
/** Middle band used for Google's hero image. */
export const HERO_BAND = { y: Math.round(ART_H * 0.3), h: Math.round((ART_W * HERO_H) / HERO_W) };
/** Areas Wallet draws over (approximate, so owners keep words clear of them). */
export const ZONES = {
  top: { y: 0, h: 250, label: 'Logo & balance' },
  bottom: { y: 730, h: ART_H - 730, label: 'Name, details & QR code' },
};

export type ProgressIcon = 'star' | 'heart' | 'coffee' | 'pizza' | 'fish' | 'cake' | 'drink' | 'sandwich' | 'donut' | 'icecream' | 'chicken' | 'gift' | 'check' | 'scissors' | 'dumbbell' | 'paw';

interface ElBase {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
}
export interface TextEl extends ElBase {
  kind: 'text';
  text: string;
  font: string;
  size: number;
  color: string;
  weight: 500 | 700 | 900;
  align: 'left' | 'center' | 'right';
  italic?: boolean;
  shadow?: boolean;
}
export interface ImageEl extends ElBase {
  kind: 'image';
  url: string;
  fit: 'cover' | 'contain';
  radius: number;
  opacity: number;
}
export interface ShapeEl extends ElBase {
  kind: 'shape';
  color: string;
  radius: number;
  opacity: number;
  /** Fade the shape to see-through: down = solid at the bottom. */
  fade?: 'none' | 'down' | 'up';
}
export interface ProgressEl extends ElBase {
  kind: 'progress';
  look: 'icons' | 'bar';
  icon: ProgressIcon;
  filled: string;
  empty: string;
}
export type ArtEl = TextEl | ImageEl | ShapeEl | ProgressEl;

export interface PassField {
  label: string;
  value: string;
}

export type ActionType = 'viewMembership' | 'membershipBenefits';
export interface FeaturedAction {
  type: ActionType;
  url: string;
}

export interface CardDesign {
  v: 2;
  lookId: string | null;
  colours: { bg: string; text: string; label: string };
  logoUrl: string | null;
  logoText: string;
  art: { bg: string; bgImage: string | null; elements: ArtEl[] };
  header: PassField;
  primary: PassField[];
  footer: PassField;
  backFields: PassField[];
  actions: FeaturedAction[];
  barcode: 'qr' | 'code128';
}

export interface Program {
  type: 'stamps' | 'points';
  goal: number;
  reward: string;
}

export interface PassCtx extends Program {
  balance: number;
  shop: string;
  name: string;
}

/** iOS 27 featured actions (up to two, shown as buttons under the card). Wallet picks the icon and wording. */
export const ACTIONS: { type: ActionType; label: string; hint: string }[] = [
  { type: 'membershipBenefits', label: 'Benefits', hint: 'Your rewards and offers page' },
  { type: 'viewMembership', label: 'Membership', hint: 'Their account or your website' },
];

export const FONTS = ['Anton', 'Bebas Neue', 'Archivo Black', 'Montserrat', 'Inter', 'Oswald', 'Fredoka', 'Playfair Display', 'DM Serif Display', 'Pacifico', 'Permanent Marker', 'Caveat', 'Bungee', 'Lobster'];
export const FONT_CSS =
  'https://fonts.googleapis.com/css2?family=Anton&family=Bebas+Neue&family=Archivo+Black&family=Montserrat:wght@500;700;900&family=Oswald:wght@500;700&family=Fredoka:wght@500;700&family=Playfair+Display:wght@700;900&family=DM+Serif+Display&family=Pacifico&family=Permanent+Marker&family=Caveat:wght@500;700&family=Bungee&family=Lobster&display=swap';

export const ICONS: { id: ProgressIcon; label: string }[] = [
  { id: 'star', label: 'Star' },
  { id: 'coffee', label: 'Coffee' },
  { id: 'pizza', label: 'Pizza' },
  { id: 'fish', label: 'Fish' },
  { id: 'cake', label: 'Cake' },
  { id: 'drink', label: 'Drink' },
  { id: 'sandwich', label: 'Sandwich' },
  { id: 'chicken', label: 'Chicken' },
  { id: 'donut', label: 'Doughnut' },
  { id: 'icecream', label: 'Ice cream' },
  { id: 'scissors', label: 'Hair' },
  { id: 'dumbbell', label: 'Gym' },
  { id: 'paw', label: 'Pets' },
  { id: 'heart', label: 'Heart' },
  { id: 'gift', label: 'Gift' },
  { id: 'check', label: 'Tick' },
];

export const TOKENS: { token: string; label: string }[] = [
  { token: '{reward}', label: 'Reward' },
  { token: '{goal}', label: 'Goal' },
  { token: '{left}', label: 'How many left' },
  { token: '{balance}', label: 'Their balance' },
  { token: '{name}', label: 'Their name' },
  { token: '{shop}', label: 'Business name' },
];

export const uid = () => Math.random().toString(36).slice(2, 10);

export function unitWord(t: Program['type'], n: number) {
  return t === 'points' ? (n === 1 ? 'point' : 'points') : n === 1 ? 'stamp' : 'stamps';
}

export function fill(text: string, ctx: PassCtx): string {
  const left = Math.max(0, ctx.goal - ctx.balance);
  return text
    .replace(/\{reward\}/gi, ctx.reward)
    .replace(/\{goal\}/gi, String(ctx.goal))
    .replace(/\{left\}/gi, `${left} ${unitWord(ctx.type, left)}`)
    .replace(/\{balance\}/gi, String(ctx.balance))
    .replace(/\{name\}/gi, ctx.name)
    .replace(/\{shop\}/gi, ctx.shop);
}

/** Card art is drawn once per step of progress, so each customer's card shows their own stamps. */
export function artSteps(p: Program): number {
  return p.type === 'stamps' && p.goal <= 20 ? p.goal + 1 : 21;
}
export function stepBalance(p: Program, step: number): number {
  return p.type === 'stamps' && p.goal <= 20 ? step : Math.round((p.goal * step) / 20);
}
export function stepFor(p: Program, balance: number): number {
  if (p.type === 'stamps' && p.goal <= 20) return Math.min(balance, p.goal);
  return Math.floor(Math.min(1, balance / Math.max(1, p.goal)) * 20);
}

export const progressShare = (ctx: PassCtx) => (ctx.goal ? Math.max(0, Math.min(1, ctx.balance / ctx.goal)) : 0);

/* ───────────────────────── ready-made looks ───────────────────────── */

export interface LookBrand {
  name: string;
  logoUrl: string | null;
  primary: string;
  secondary: string;
  photo: string | null;
}

const readable = (bg: string, want: string) => (contrast(want, bg) >= 2.6 ? want : textOn(bg));

export interface Look {
  id: string;
  name: string;
  hint: string;
  build: (b: LookBrand, p: Program) => Pick<CardDesign, 'colours' | 'art' | 'lookId'>;
}

const stampsOrBar = (p: Program): ProgressEl['look'] => (p.type === 'stamps' && p.goal <= 12 ? 'icons' : 'bar');

export const LOOKS: Look[] = [
  {
    id: 'photo',
    name: 'Hero photo',
    hint: 'Your best photo, full bleed',
    build: (b, p) => ({
      lookId: 'photo',
      colours: { bg: '#111111', text: '#FFFFFF', label: readable('#111111', b.secondary) },
      art: {
        bg: b.primary,
        bgImage: b.photo,
        elements: [
          { id: uid(), kind: 'shape', x: 0, y: 0, w: ART_W, h: 420, rotation: 0, color: '#000000', radius: 0, opacity: 0.55, fade: 'up' },
          { id: uid(), kind: 'shape', x: 0, y: 420, w: ART_W, h: ART_H - 420, rotation: 0, color: '#000000', radius: 0, opacity: 0.85, fade: 'down' },
          { id: uid(), kind: 'text', x: 72, y: 262, w: 930, h: 190, rotation: 0, text: '{reward}', font: 'Bebas Neue', size: 170, color: '#FFFFFF', weight: 500, align: 'left', shadow: true },
          { id: uid(), kind: 'text', x: 72, y: 452, w: 930, h: 80, rotation: 0, text: "You're {left} away", font: 'Montserrat', size: 52, color: b.secondary, weight: 700, align: 'left', shadow: true },
          { id: uid(), kind: 'progress', x: 72, y: 550, w: 930, h: 150, rotation: 0, look: stampsOrBar(p), icon: 'star', filled: b.secondary, empty: '#3A3A3A' },
        ],
      },
    }),
  },
  {
    id: 'bold',
    name: 'Bold colour',
    hint: 'Your colours, big and bright',
    build: (b, p) => {
      const ink = textOn(b.primary);
      return {
        lookId: 'bold',
        colours: { bg: b.primary, text: ink, label: readable(b.primary, b.secondary) },
        art: {
          bg: b.primary,
          bgImage: null,
          elements: [
            { id: uid(), kind: 'shape', x: 640, y: 180, w: 760, h: 760, rotation: 0, color: b.secondary, radius: 999, opacity: 1 },
            { id: uid(), kind: 'shape', x: -300, y: 900, w: 700, h: 700, rotation: 0, color: mix(b.primary, '#000000', 0.25), radius: 999, opacity: 1 },
            ...(b.photo ? [{ id: uid(), kind: 'image', x: 720, y: 250, w: 420, h: 420, rotation: 0, url: b.photo, fit: 'cover', radius: 999, opacity: 1 } as ImageEl] : []),
            { id: uid(), kind: 'text', x: 72, y: 262, w: 580, h: 260, rotation: 0, text: p.type === 'stamps' ? `${p.goal} stamps\n= {reward}` : 'Points on\nevery order', font: 'Anton', size: 104, color: ink, weight: 500, align: 'left' },
            { id: uid(), kind: 'progress', x: 72, y: 550, w: 930, h: 150, rotation: 0, look: stampsOrBar(p), icon: 'star', filled: b.secondary, empty: mix(ink, b.primary, 0.78) },
          ],
        },
      };
    },
  },
  {
    id: 'clean',
    name: 'Clean & light',
    hint: 'White card with your colour',
    build: (b, p) => {
      const accent = readable('#FFFFFF', b.primary);
      return {
        lookId: 'clean',
        colours: { bg: '#FFFFFF', text: '#111827', label: accent },
        art: {
          bg: '#FFFFFF',
          bgImage: null,
          elements: [
            { id: uid(), kind: 'shape', x: 0, y: 0, w: ART_W, h: 24, rotation: 0, color: b.primary, radius: 0, opacity: 1 },
            { id: uid(), kind: 'shape', x: 640, y: 980, w: 700, h: 700, rotation: 0, color: mix(b.primary, '#FFFFFF', 0.85), radius: 999, opacity: 1 },
            { id: uid(), kind: 'text', x: 72, y: 262, w: 930, h: 70, rotation: 0, text: 'Your rewards', font: 'Inter', size: 48, color: '#6B7280', weight: 700, align: 'left' },
            { id: uid(), kind: 'text', x: 72, y: 332, w: 930, h: 200, rotation: 0, text: '{left} until\n{reward}', font: 'Montserrat', size: 84, color: accent, weight: 900, align: 'left' },
            { id: uid(), kind: 'progress', x: 72, y: 550, w: 930, h: 150, rotation: 0, look: stampsOrBar(p), icon: 'check', filled: b.primary, empty: '#E5E7EB' },
          ],
        },
      };
    },
  },
  {
    id: 'number',
    name: 'Big number',
    hint: 'Their balance, huge',
    build: (b, p) => {
      const bg = mix(b.primary, '#000000', 0.55);
      return {
        lookId: 'number',
        colours: { bg, text: '#FFFFFF', label: readable(bg, b.secondary) },
        art: {
          bg,
          bgImage: null,
          elements: [
            { id: uid(), kind: 'shape', x: 72, y: 262, w: 930, h: 440, rotation: 0, color: b.primary, radius: 64, opacity: 1 },
            { id: uid(), kind: 'text', x: 110, y: 270, w: 480, h: 300, rotation: 0, text: '{balance}', font: 'Anton', size: 300, color: textOn(b.primary), weight: 500, align: 'left' },
            { id: uid(), kind: 'text', x: 580, y: 320, w: 390, h: 220, rotation: 0, text: p.type === 'stamps' ? 'stamps so far' : 'points so far', font: 'Montserrat', size: 56, color: textOn(b.primary), weight: 900, align: 'left' },
            { id: uid(), kind: 'progress', x: 110, y: 590, w: 854, h: 80, rotation: 0, look: 'bar', icon: 'star', filled: b.secondary, empty: mix(b.primary, '#000000', 0.3) },
          ],
        },
      };
    },
  },
];

export function defaultDesign(b: LookBrand, p: Program, lookId = 'bold'): CardDesign {
  const look = (LOOKS.find((l) => l.id === lookId) ?? LOOKS[1]).build(b, p);
  return {
    v: 2,
    ...look,
    logoUrl: b.logoUrl,
    logoText: b.name,
    header: { label: p.type === 'stamps' ? 'STAMPS' : 'POINTS', value: '{balance}' },
    primary: [{ label: '', value: '{name}' }],
    footer: { label: '', value: 'Next: {reward}' },
    backFields: [
      { label: 'How it works', value: p.type === 'stamps' ? `Get a stamp every time you visit. Collect ${p.goal} for {reward}.` : 'Earn points every time you visit and swap them for rewards.' },
    ],
    actions: [],
    barcode: 'qr',
  };
}

export function normaliseDesign(raw: unknown, fallback: CardDesign): CardDesign {
  if (!raw || typeof raw !== 'object' || (raw as CardDesign).v !== 2) return fallback;
  const d = raw as Partial<CardDesign>;
  return {
    ...fallback,
    ...d,
    v: 2,
    colours: {
      bg: normHex(d.colours?.bg, fallback.colours.bg),
      text: normHex(d.colours?.text, fallback.colours.text),
      label: normHex(d.colours?.label, fallback.colours.label),
    },
    primary: Array.isArray(d.primary) ? d.primary.slice(0, 2) : fallback.primary,
    backFields: Array.isArray(d.backFields) ? d.backFields.slice(0, 8) : fallback.backFields,
    actions: Array.isArray(d.actions) ? d.actions.slice(0, 2) : [],
    art: {
      bg: d.art?.bg || fallback.art.bg,
      bgImage: d.art?.bgImage ?? null,
      elements: Array.isArray(d.art?.elements) ? d.art!.elements : fallback.art.elements,
    },
  };
}
