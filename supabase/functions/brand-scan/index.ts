/**
 * brand-scan — reads a business's website and pulls out its name, logo, colours and photos,
 * so sign-up can build their card for them. Pictures are copied into our own storage so the
 * browser can read their colours. Works before sign-up (the card is built first, the account last).
 */
import { admin, cors, fail, json, userFrom } from '../_shared/http.ts';

const UA = 'Mozilla/5.0 (compatible; TMLoyaltyBot/1.0; +https://textmanagement.co.uk)';
const MAX_HTML = 1_500_000;
const MAX_IMG = 5_000_000;

function blockedHost(host: string): boolean {
  const h = host.toLowerCase();
  if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) {
    const [a, b] = h.split('.').map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
  }
  return h.includes(':'); // raw IPv6
}

async function fetchLimited(url: string, max: number, timeoutMs = 8000): Promise<{ res: Response; body: Uint8Array } | null> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol) || blockedHost(u.hostname)) return null;
    const res = await fetch(u, { headers: { 'User-Agent': UA, Accept: '*/*' }, redirect: 'follow', signal: ctl.signal });
    if (!res.ok || !res.body) return null;
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > max) {
        await reader.cancel();
        break;
      }
      chunks.push(value);
    }
    const body = new Uint8Array(size > max ? max : size);
    let o = 0;
    for (const c of chunks) {
      if (o + c.length > body.length) break;
      body.set(c, o);
      o += c.length;
    }
    return { res, body };
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

const attr = (tag: string, name: string) => {
  const m = tag.match(new RegExp(`${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return m ? (m[2] ?? m[3] ?? m[4] ?? '').trim() : '';
};
const decode = (s: string) =>
  s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));

function parse(html: string, base: string) {
  const abs = (u: string) => {
    try {
      return u ? new URL(decode(u), base).toString() : '';
    } catch {
      return '';
    }
  };
  const metas = [...html.matchAll(/<meta\b[^>]*>/gi)].map((m) => m[0]);
  const meta = (key: string) => {
    for (const t of metas) {
      const k = (attr(t, 'property') || attr(t, 'name') || attr(t, 'itemprop')).toLowerCase();
      if (k === key) return decode(attr(t, 'content'));
    }
    return '';
  };
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]);
  const icons = links
    .filter((t) => /icon/i.test(attr(t, 'rel')))
    .map((t) => {
      const sizes = attr(t, 'sizes');
      const n = Number(sizes.split('x')[0]) || (/apple-touch/i.test(attr(t, 'rel')) ? 180 : 32);
      return { url: abs(attr(t, 'href')), size: /\.svg/i.test(attr(t, 'href')) ? 512 : n };
    })
    .filter((i) => i.url)
    .sort((a, b) => b.size - a.size);

  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const logoImg = imgs.find((t) => /logo/i.test(`${attr(t, 'class')} ${attr(t, 'id')} ${attr(t, 'alt')} ${attr(t, 'src')}`));
  const logoSrc = logoImg ? abs(attr(logoImg, 'src') || attr(logoImg, 'data-src')) : '';

  const title = decode((html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? '').trim());
  const siteName = meta('og:site_name') || meta('application-name') || title.split(/\s[|\-–—•:]\s/)[0] || '';

  const photos = [meta('og:image'), meta('twitter:image'), ...imgs.map((t) => abs(attr(t, 'src') || attr(t, 'data-src')))]
    .map((u) => (u.startsWith('http') ? u : abs(u)))
    .filter((u) => u && !/logo|icon|sprite|favicon|\.svg|data:|pixel|tracking|badge|payment|visa|mastercard/i.test(u));

  return {
    name: decode(siteName).trim().slice(0, 80),
    description: (meta('og:description') || meta('description')).slice(0, 240),
    themeColor: meta('theme-color'),
    logo: logoSrc && !/\.svg(\?|$)/i.test(logoSrc) ? logoSrc : '',
    icon: icons.find((i) => !/\.svg(\?|$)/i.test(i.url) && i.size >= 120)?.url ?? '',
    photos: [...new Set(photos)].slice(0, 12),
  };
}

async function keep(url: string, folder: string, name: string): Promise<string | null> {
  if (!url) return null;
  const got = await fetchLimited(url, MAX_IMG);
  if (!got) return null;
  const type = (got.res.headers.get('content-type') ?? '').split(';')[0].trim();
  if (!/^image\/(png|jpe?g|webp|gif)$/.test(type) || got.body.length < 600) return null;
  const ext = type.split('/')[1].replace('jpeg', 'jpg');
  const path = `scan/${folder}/${name}.${ext}`;
  const { error } = await admin().storage.from('brand').upload(path, got.body, { contentType: type, upsert: true, cacheControl: '31536000' });
  if (error) return null;
  return admin().storage.from('brand').getPublicUrl(path).data.publicUrl;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return fail('POST only', 405);
  const user = await userFrom(req);

  let input = '';
  try {
    input = String((await req.json())?.url ?? '').trim();
  } catch {
    return fail('Send a website address');
  }
  if (!input) return fail('Send a website address');

  // Instagram / Facebook pages don't let us read them — use the handle as the name.
  const social = input.match(/(?:instagram\.com|facebook\.com|tiktok\.com\/@?)\/?@?([A-Za-z0-9._-]{2,40})/i) || input.match(/^@([A-Za-z0-9._]{2,40})$/);
  if (social) {
    const handle = social[1].replace(/[._-]+/g, ' ').trim();
    return json({ name: handle.replace(/\b\w/g, (c) => c.toUpperCase()), logo: null, photos: [], themeColor: null, source: 'social' });
  }

  const url = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  const page = await fetchLimited(url, MAX_HTML, 9000);
  if (!page) return json({ name: null, logo: null, photos: [], themeColor: null, source: 'none' });
  const html = new TextDecoder().decode(page.body);
  const found = parse(html, page.res.url || url);

  const folder = `${user ? user.id.slice(0, 8) : 'guest'}-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 6)}`;
  const [logo, icon, ...photos] = await Promise.all([
    keep(found.logo, folder, 'logo'),
    keep(found.icon, folder, 'icon'),
    ...found.photos.slice(0, user ? 6 : 4).map((p, i) => keep(p, folder, `photo-${i}`)),
  ]);

  return json({
    name: found.name || null,
    description: found.description || null,
    themeColor: /^#[0-9a-f]{3,6}$/i.test(found.themeColor) ? found.themeColor : null,
    logo: logo ?? icon ?? null,
    icon: icon ?? null,
    photos: photos.filter(Boolean),
    website: page.res.url || url,
    source: 'website',
  });
});
