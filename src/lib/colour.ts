/* Small colour helpers — enough to make readable cards from any brand colour. */
export function normHex(input: string | null | undefined, fallback: string): string {
  if (!input) return fallback;
  let h = input.trim();
  if (/^#[0-9a-f]{3}$/i.test(h)) h = `#${h[1]}${h[1]}${h[2]}${h[2]}${h[3]}${h[3]}`;
  return /^#[0-9a-f]{6}$/i.test(h) ? h.toUpperCase() : fallback;
}
export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgbToHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
export function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
}
export function textOn(bg: string): string {
  return contrast(bg, '#FFFFFF') >= contrast(bg, '#141414') ? '#FFFFFF' : '#141414';
}
export const isHex = (c: string) => /^#[0-9a-f]{6}$/i.test(c);

/** Reads an image and returns its most common strong colours (for brand colours from a logo). */
export async function coloursFromImage(url: string): Promise<string[]> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.crossOrigin = 'anonymous';
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const size = 48;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return [];
    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);
    const buckets = new Map<string, { n: number; c: number; r: number; g: number; b: number }>();
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 200) continue;
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      const mx = Math.max(r, g, b);
      const mn = Math.min(r, g, b);
      if (mx > 240 && mn > 225) continue; // near white
      if (mx < 18) continue; // near black
      const key = `${r >> 5}-${g >> 5}-${b >> 5}`;
      const e = buckets.get(key) ?? { n: 0, c: 0, r: 0, g: 0, b: 0 };
      e.c += 1;
      e.n += 1 + (mx - mn) / 64; // favour saturated colours
      e.r += r;
      e.g += g;
      e.b += b;
      buckets.set(key, e);
    }
    return [...buckets.values()]
      .sort((a, b) => b.n - a.n)
      .slice(0, 4)
      .map((e) => rgbToHex(e.r / e.c, e.g / e.c, e.b / e.c));
  } catch {
    return [];
  }
}
