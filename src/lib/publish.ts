/**
 * Publishing a card: draws the artwork once per step of progress (0 stamps, 1 stamp, …) plus
 * Google's banner crop of each, uploads them, and saves the design as live.
 */
import { createElement } from 'react';
import { api } from './api';
import { renderToPng } from './render';
import { ART_H, ART_W, HERO_BAND, artSteps, stepBalance, type CardDesign, type PassCtx, type Program } from './pass';
import { Art } from '@/components/pass/Art';

function Hero({ design, ctx }: { design: CardDesign; ctx: PassCtx }) {
  return createElement(
    'div',
    { style: { width: ART_W, height: HERO_BAND.h, overflow: 'hidden', position: 'relative' } },
    createElement('div', { style: { position: 'absolute', left: 0, top: -HERO_BAND.y } }, createElement(Art, { design, ctx })),
  );
}

export async function publishCard(businessId: string, design: CardDesign, program: Program, shop: string, onProgress?: (done: number, total: number) => void) {
  const steps = artSteps(program);
  const stamp = Date.now().toString(36);
  const out: { art: string; hero: string }[] = [];
  for (let i = 0; i < steps; i += 1) {
    onProgress?.(i, steps);
    const ctx: PassCtx = { ...program, balance: stepBalance(program, i), shop, name: '' };
    const [art, hero] = await Promise.all([
      renderToPng(createElement(Art, { design, ctx }), ART_W, ART_H),
      renderToPng(createElement(Hero, { design, ctx }), ART_W, HERO_BAND.h),
    ]);
    const [artUrl, heroUrl] = await Promise.all([
      api.upload(`b/${businessId}/card-${stamp}/art-${i}.png`, art, 'image/png'),
      api.upload(`b/${businessId}/card-${stamp}/hero-${i}.png`, hero, 'image/png'),
    ]);
    out.push({ art: artUrl, hero: heroUrl });
  }
  onProgress?.(steps, steps);
  return api.saveDesign(businessId, design, true, out);
}
