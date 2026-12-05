/** Gifts track their own care count and local calendar day. */
export interface GiftProgress {
  careSinceGift: number;
  gifts: number;
  lastDay: string;
}

export type GiftKind = 'flower' | 'yarn';

const storageKey = 'darchein:gift:v1';
export const giftRules = { care: 12, bond: 15, coins: 10, extraBond: 2 } as const;
const surpriseLine = 'بیا بگیر. امروز نوبت منه که خوشحالت کنم.';
export const giftText = {
  handover: {
    flower: ['این گل رو برای تو آوردم.', surpriseLine],
    yarn: ['این کاموا مال تو… فقط بعضی وقتا قرضم بده.', surpriseLine],
  },
  photo: {
    flower: ['صبر کن، گل توی عکس معلوم باشه!', 'این عکسو نگه دار، باشه؟'],
    yarn: ['این عکسو نگه دار، باشه؟'],
  },
  caption: { flower: 'اولین هدیهٔ دارچین', yarn: 'هدیهٔ دارچین' },
};
const empty: GiftProgress = { careSinceGift: 0, gifts: 0, lastDay: '' };

function readCount(value: unknown): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

let current: GiftProgress = empty;

export function loadGift(): GiftProgress {
  try {
    const saved: Partial<GiftProgress> | null = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (saved) {
      current = {
        careSinceGift: Math.min(readCount(saved.careSinceGift), giftRules.care),
        gifts: readCount(saved.gifts),
        lastDay: typeof saved.lastDay === 'string' ? saved.lastDay : '',
      };
    }
  } catch {
    // Keep progress in memory when the browser does not allow access to storage.
  }
  return current;
}

function saveGift(next: GiftProgress) {
  current = next;
  try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* memory-only session */ }
}

export function recordGiftCare() {
  const saved = loadGift();
  if (saved.careSinceGift < giftRules.care) saveGift({ ...saved, careSinceGift: saved.careSinceGift + 1 });
}

export function nextGift(progress: GiftProgress, bond: number, day: string): GiftKind | null {
  if (progress.careSinceGift < giftRules.care || bond < giftRules.bond || progress.lastDay === day) return null;
  return progress.gifts === 0 ? 'flower' : 'yarn';
}

/** Skip gifts already recorded by the time the handover finishes. */
export function collectGift(kind: GiftKind, bond: number, day: string): boolean {
  const saved = loadGift();
  if (nextGift(saved, bond, day) !== kind) return false;
  saveGift({ careSinceGift: 0, gifts: saved.gifts + 1, lastDay: day });
  return true;
}
