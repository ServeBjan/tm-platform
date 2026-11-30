/**
 * Texts & campaigns — demo layer. Campaigns and automations are kept in this browser
 * until TM's SMS/RCS route is plugged in; then the same shapes move to the database.
 */

export type Channel = 'sms' | 'rcs' | 'wallet';
export type Audience = 'everyone' | 'ready' | 'lapsed' | 'new' | 'close';

export interface Campaign {
  id: string;
  name: string;
  channel: Channel;
  audience: Audience;
  sender: string;
  body: string;
  rcs: { title: string; button: string; link: string; image: string | null };
  when: 'now' | 'later';
  at: string | null;
  recipients: number;
  created_at: string;
  status: 'waiting' | 'scheduled';
}

export interface Automation {
  id: 'welcome' | 'ready' | 'close' | 'miss' | 'birthday';
  on: boolean;
  channel: Channel;
  body: string;
  days?: number;
}

export const CHANNELS: { id: Channel; label: string; blurb: string }[] = [
  { id: 'sms', label: 'SMS', blurb: 'Lands on every phone' },
  { id: 'rcs', label: 'RCS', blurb: 'Pictures and buttons' },
  { id: 'wallet', label: 'Wallet', blurb: 'On their card — free' },
];

export const AUDIENCES: { id: Audience; label: string; blurb: string }[] = [
  { id: 'everyone', label: 'Everyone', blurb: 'All members who said yes' },
  { id: 'ready', label: 'Reward ready', blurb: 'Earned it, not used it' },
  { id: 'close', label: 'Nearly there', blurb: 'One or two away' },
  { id: 'lapsed', label: 'Not seen lately', blurb: 'No visit in 30 days' },
  { id: 'new', label: 'New this week', blurb: 'Joined in the last 7 days' },
];

export const TOKENS = [
  { key: '{name}', label: 'First name' },
  { key: '{balance}', label: 'Balance' },
  { key: '{reward}', label: 'Reward' },
  { key: '{link}', label: 'Card link' },
];

export const TEMPLATES: { title: string; emoji: string; channel: Channel; audience: Audience; body: string }[] = [
  { title: 'Quiet day boost', emoji: '☕', channel: 'sms', audience: 'everyone', body: 'Hi {name}! Double stamps all day today at {shop}. Show your card at the till! {link}' },
  { title: 'We miss you', emoji: '💚', channel: 'sms', audience: 'lapsed', body: 'Hi {name}, it’s been a while! Pop in this week and we’ll add a bonus stamp to your card. {link}' },
  { title: 'Reward waiting', emoji: '🎁', channel: 'wallet', audience: 'ready', body: 'Your {reward} is ready, {name}! Show this card next time you’re in.' },
  { title: 'New on the menu', emoji: '✨', channel: 'rcs', audience: 'everyone', body: 'Something new just landed at {shop}. Be one of the first to try it — members get a stamp on it too.' },
];

/** GSM-7 basic + extension characters; anything else forces Unicode (70 a text). */
const GSM = '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà';
const GSM_EXT = '^{}\\[~]|€';

export function smsParts(text: string): { chars: number; parts: number; unicode: boolean; perPart: number } {
  let unicode = false;
  let chars = 0;
  for (const ch of text) {
    if (GSM.includes(ch)) chars += 1;
    else if (GSM_EXT.includes(ch)) chars += 2;
    else {
      unicode = true;
      break;
    }
  }
  if (unicode) chars = [...text].length;
  const single = unicode ? 70 : 160;
  const multi = unicode ? 67 : 153;
  const parts = chars === 0 ? 0 : chars <= single ? 1 : Math.ceil(chars / multi);
  return { chars, parts, unicode, perPart: parts <= 1 ? single : multi };
}

/** UK alphanumeric sender IDs: up to 11 letters/numbers, must contain a letter. */
export const cleanSender = (s: string) => s.replace(/[^A-Za-z0-9 ]/g, '').slice(0, 11);

export function fillText(body: string, v: { name: string; balance: number; reward: string; shop: string; link: string }) {
  return body
    .replace(/\{name\}/g, v.name)
    .replace(/\{balance\}/g, String(v.balance))
    .replace(/\{reward\}/g, v.reward)
    .replace(/\{shop\}/g, v.shop)
    .replace(/\{link\}/g, v.link);
}

export const OPT_OUT = 'Reply STOP to opt out';

const key = (bid: string, what: string) => `tm-texts:${bid}:${what}`;
function read<T>(k: string, fallback: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* storage can be blocked — the demo still works for this visit */
  }
}

export const store = {
  campaigns: (bid: string) => read<Campaign[]>(key(bid, 'campaigns'), []),
  saveCampaigns: (bid: string, list: Campaign[]) => write(key(bid, 'campaigns'), list),
  automations: (bid: string): Automation[] => {
    const saved = read<Automation[]>(key(bid, 'automations'), []);
    return DEFAULT_AUTOMATIONS.map((d) => ({ ...d, ...(saved.find((s) => s.id === d.id) ?? {}) }));
  },
  saveAutomations: (bid: string, list: Automation[]) => write(key(bid, 'automations'), list),
};

export const AUTOMATION_INFO: Record<Automation['id'], { title: string; when: string; emoji: string }> = {
  welcome: { title: 'Welcome', when: 'Straight after someone joins', emoji: '👋' },
  close: { title: 'One to go', emoji: '🔥', when: 'When they’re one stamp away' },
  ready: { title: 'Reward ready', emoji: '🎁', when: 'The moment they earn their reward' },
  miss: { title: 'We miss you', emoji: '💚', when: 'When they haven’t visited for a while' },
  birthday: { title: 'Birthday treat', emoji: '🎂', when: 'On their birthday' },
};

const DEFAULT_AUTOMATIONS: Automation[] = [
  { id: 'welcome', on: true, channel: 'wallet', body: 'Welcome to {shop}, {name}! Your card is ready — show it at the till to collect.' },
  { id: 'close', on: true, channel: 'wallet', body: 'Just one more to go, {name} — your {reward} is nearly yours!' },
  { id: 'ready', on: true, channel: 'wallet', body: 'Your {reward} is ready! Show this card next time you’re in.' },
  { id: 'miss', on: false, channel: 'sms', days: 30, body: 'Hi {name}, we haven’t seen you in a while! Pop in this week for a bonus stamp. {link}' },
  { id: 'birthday', on: false, channel: 'sms', body: 'Happy birthday {name}! 🎂 Your treat from {shop} is waiting on your card. {link}' },
];
