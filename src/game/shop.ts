import type { PetState } from './feeding';

export type Slot = 'neck' | 'head';
export type ItemKind = 'wear' | 'toy' | 'decor';

export interface ShopItem {
  id: string;
  label: string;
  price: number;
  kind: ItemKind;
  /** Wearables share a slot: a collar and a bow tie cannot both be on. */
  slot?: Slot;
  /** Where the item ends up, shown on its card. */
  note: string;
  /** A colour variant of another wearable: drawn from `base` with its hue band around `hue[0]` turned to `hue[1]`. */
  base?: string;
  hue?: [from: number, to: number, band: number];
  /** The colour shown on its card. */
  swatch?: string;
}

export const catalog: readonly ShopItem[] = [
  { id: 'collar', label: 'قلادهٔ زنگوله‌دار', price: 20, kind: 'wear', slot: 'neck', note: 'دور گردن' },
  { id: 'bow', label: 'پاپیون خال‌خالی', price: 30, kind: 'wear', slot: 'neck', note: 'دور گردن' },
  { id: 'hat', label: 'کلاه بافتنی', price: 60, kind: 'wear', slot: 'head', note: 'روی سر' },
  // colour variants, priced like their base item (approved)
  { id: 'hat-pink', label: 'کلاه بافتنی صورتی', price: 60, kind: 'wear', slot: 'head', note: 'روی سر', base: 'hat', hue: [35, 335, 30], swatch: '#e58fb1' },
  { id: 'hat-blue', label: 'کلاه بافتنی آبی', price: 60, kind: 'wear', slot: 'head', note: 'روی سر', base: 'hat', hue: [35, 205, 30], swatch: '#6fa3d8' },
  { id: 'collar-blue', label: 'قلادهٔ آبی', price: 20, kind: 'wear', slot: 'neck', note: 'دور گردن', base: 'collar', hue: [10, 212, 16], swatch: '#4f86c6' },
  { id: 'collar-purple', label: 'قلادهٔ بنفش', price: 20, kind: 'wear', slot: 'neck', note: 'دور گردن', base: 'collar', hue: [10, 280, 16], swatch: '#9a6cc4' },
  { id: 'bow-red', label: 'پاپیون قرمز', price: 30, kind: 'wear', slot: 'neck', note: 'دور گردن', base: 'bow', hue: [88, 355, 30], swatch: '#d0525a' },
  { id: 'bow-blue', label: 'پاپیون آبی', price: 30, kind: 'wear', slot: 'neck', note: 'دور گردن', base: 'bow', hue: [88, 210, 30], swatch: '#5a8fd0' },
  { id: 'blue-yarn', label: 'کاموای آبی', price: 25, kind: 'toy', note: 'برای توپ‌بازی' },
  { id: 'wand', label: 'چوب پَر', price: 40, kind: 'toy', note: 'یه بازی تازه تو آشپزخونه' },
  { id: 'plant', label: 'گلدون مونسترا', price: 30, kind: 'decor', note: 'اتاق خواب' },
  { id: 'rug', label: 'فرشینهٔ بافتنی', price: 50, kind: 'decor', note: 'آشپزخونه' },
];

export type CoinAction = 'pet' | 'feed' | 'ball' | 'wand' | 'bath' | 'wake';

const coinReward = 5;
const coinRest = 30_000;
const dailyBonus = 30;
export const startingCoins = 100;

export function item(id: string) {
  return catalog.find((entry) => entry.id === id);
}

/** Five coins for a care action, once per action every 30 seconds so repeated taps do not farm coins. */
export function earnCoins(state: PetState, action: CoinAction, now = Date.now()): { state: PetState; earned: number } {
  const last = state.earnedAt?.[action] ?? 0;
  const since = now - last;
  if (since >= 0 && since < coinRest) return { state, earned: 0 };
  return { state: { ...state, coins: state.coins + coinReward, earnedAt: { ...state.earnedAt, [action]: now } }, earned: coinReward };
}

export function dayKey(now = Date.now()) {
  const date = new Date(now);
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

/** Thirty coins the first time the game is opened on a new calendar day. */
export function claimDailyBonus(state: PetState, now = Date.now()): { state: PetState; earned: number } {
  const today = dayKey(now);
  if (state.bonusDay === today) return { state, earned: 0 };
  return { state: { ...state, coins: state.coins + dailyBonus, bonusDay: today }, earned: dailyBonus };
}

export type ShopResult = { ok: boolean; state: PetState; message: string };

export function buy(state: PetState, id: string): ShopResult {
  const entry = item(id);
  if (!entry) return { ok: false, state, message: 'این کالا پیدا نشد.' };
  if (state.owned.includes(id)) return { ok: false, state, message: `${entry.label} رو قبلاً خریدی.` };
  if (state.coins < entry.price) return { ok: false, state, message: `برای ${entry.label} سکهٔ کافی نداری.` };
  const bought = { ...state, coins: state.coins - entry.price, owned: [...state.owned, id] };
  // A new purchase goes straight into use.
  return { ok: true, state: use(bought, id).state, message: `${entry.label} خریدی!` };
}

/** Wear or take off, use a toy, or place and remove decor. */
export function use(state: PetState, id: string): ShopResult {
  const entry = item(id);
  if (!entry || !state.owned.includes(id)) return { ok: false, state, message: 'اول باید بخریش.' };
  if (entry.kind === 'wear' && entry.slot) {
    const on = state.worn[entry.slot] === id;
    const worn = { ...state.worn, [entry.slot]: on ? undefined : id };
    return { ok: true, state: { ...state, worn }, message: on ? `${entry.label} رو درآوردی.` : `${entry.label} رو پوشوندی.` };
  }
  if (id === 'blue-yarn') {
    const on = state.ball === id;
    return { ok: true, state: { ...state, ball: on ? undefined : id }, message: on ? 'کاموای قبلی برگشت.' : 'از این به بعد با کاموای آبی بازی می‌کنید.' };
  }
  if (entry.kind === 'decor') {
    const on = state.decor.includes(id);
    return { ok: true, state: { ...state, decor: on ? state.decor.filter((d) => d !== id) : [...state.decor, id] }, message: on ? `${entry.label} رو برداشتی.` : `${entry.label} رو گذاشتی تو ${entry.note}.` };
  }
  return { ok: true, state, message: `${entry.label} مال توئه.` };
}

export function inUse(state: PetState, id: string) {
  const entry = item(id);
  if (!entry) return false;
  if (entry.slot) return state.worn[entry.slot] === id;
  if (id === 'blue-yarn') return state.ball === id;
  if (entry.kind === 'decor') return state.decor.includes(id);
  return state.owned.includes(id);
}
