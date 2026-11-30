/**
 * Draws React nodes off-screen at full size and returns PNGs (for publishing card artwork).
 * A renderer works out the fonts once and reuses them, so drawing many pictures in a row is fast.
 */
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { getFontEmbedCSS, toBlob } from 'html-to-image';

const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

async function imagesReady(host: HTMLElement) {
  const imgs = Array.from(host.querySelectorAll('img'));
  await Promise.all(
    imgs.map((img) =>
      img.complete && img.naturalWidth
        ? Promise.resolve()
        : new Promise<void>((res) => {
            img.addEventListener('load', () => res(), { once: true });
            img.addEventListener('error', () => res(), { once: true });
            setTimeout(res, 8000);
          }),
    ),
  );
}

export function makeRenderer() {
  let fontCss: string | null = null;
  return async function render(node: ReactNode, w: number, h: number): Promise<Blob> {
    const host = document.createElement('div');
    host.style.cssText = `position:fixed;left:-${w + 4000}px;top:0;width:${w}px;height:${h}px;pointer-events:none;`;
    document.body.appendChild(host);
    const root = createRoot(host);
    try {
      flushSync(() => root.render(node));
      await document.fonts?.ready;
      await imagesReady(host);
      await frame();
      await frame();
      const target = host.firstElementChild as HTMLElement;
      if (fontCss === null) {
        try {
          fontCss = await getFontEmbedCSS(target);
        } catch {
          fontCss = '';
        }
      }
      const blob = await toBlob(target, { width: w, height: h, pixelRatio: 1, cacheBust: false, fontEmbedCSS: fontCss || undefined, skipFonts: !fontCss });
      if (!blob) throw new Error('Could not draw the card');
      return blob;
    } finally {
      root.unmount();
      host.remove();
    }
  };
}

export const renderToPng = (node: ReactNode, w: number, h: number) => makeRenderer()(node, w, h);

/** Cuts a band out of a picture (used for Google Wallet's banner) without drawing the card again. */
export async function cropPng(png: Blob, y: number, w: number, h: number): Promise<Blob> {
  const bmp = await createImageBitmap(png);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Could not crop the picture');
  ctx.drawImage(bmp, 0, y, w, h, 0, 0, w, h);
  const out = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'));
  if (!out) throw new Error('Could not crop the picture');
  return out;
}
