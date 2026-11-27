/** Draws a React node off-screen at full size and returns it as a PNG (for publishing card artwork). */
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { toBlob } from 'html-to-image';

const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

export async function renderToPng(node: ReactNode, w: number, h: number): Promise<Blob> {
  const host = document.createElement('div');
  host.style.cssText = `position:fixed;left:-${w + 4000}px;top:0;width:${w}px;height:${h}px;pointer-events:none;`;
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    flushSync(() => root.render(node));
    await document.fonts?.ready;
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
    await frame();
    await frame();
    const target = host.firstElementChild as HTMLElement;
    const blob = await toBlob(target, { width: w, height: h, pixelRatio: 1, cacheBust: true });
    if (!blob) throw new Error('Could not draw the card');
    return blob;
  } finally {
    root.unmount();
    host.remove();
  }
}
