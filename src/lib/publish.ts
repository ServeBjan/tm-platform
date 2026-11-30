/**
 * Publishing a card: draws the artwork once per step of progress (0 stamps, 1 stamp, …), cuts
 * Google's banner from each, uploads them while the next one is drawn, and saves the design as live.
 */
import { createElement } from 'react';
import { api } from './api';
import { cropPng, makeRenderer } from './render';
import { ART_H, ART_W, HERO_BAND, artSteps, stepBalance, type CardDesign, type PassCtx, type Program } from './pass';
import { Art } from '@/components/pass/Art';

export async function publishCard(businessId: string, design: CardDesign, program: Program, shop: string, onProgress?: (done: number, total: number) => void) {
  const steps = artSteps(program);
  const stamp = Date.now().toString(36);
  const render = makeRenderer();
  const uploads: Promise<{ art: string; hero: string }>[] = [];
  let done = 0;
  onProgress?.(0, steps);
  for (let i = 0; i < steps; i += 1) {
    const ctx: PassCtx = { ...program, balance: stepBalance(program, i), shop, name: '' };
    const art = await render(createElement(Art, { design, ctx }), ART_W, ART_H);
    const hero = await cropPng(art, HERO_BAND.y, ART_W, HERO_BAND.h);
    uploads.push(
      Promise.all([
        api.upload(`b/${businessId}/card-${stamp}/art-${i}.png`, art, 'image/png'),
        api.upload(`b/${businessId}/card-${stamp}/hero-${i}.png`, hero, 'image/png'),
      ]).then(([a, h]) => {
        done += 1;
        onProgress?.(done, steps);
        return { art: a, hero: h };
      }),
    );
  }
  const out = await Promise.all(uploads);
  return api.saveDesign(businessId, design, true, out);
}
