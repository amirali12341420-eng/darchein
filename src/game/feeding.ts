import { catalog, dayKey, startingCoins } from './shop';

export const foods = {
  salmon: { label: 'لقمهٔ ماهی', fullness: 28, bond: 2, frame: 0, reaction: 'دارچین ماهی رو خورد. این خوراکیِ محبوبشه!' },
  chicken: { label: 'لقمهٔ مرغ', fullness: 20, bond: 1, frame: 1, reaction: 'دارچین مرغ رو از کف دستت گرفت. این یکی رو هم دوست داشت.' },
  mint: { label: 'بیسکویت نعنا', fullness: 0, bond: 0, frame: 2, reaction: 'دارچین بیسکویت رو بو کرد و سرش رو عقب کشید. نعنا دوست نداره.' },
} as const;

export type Food = (typeof foods)[keyof typeof foods];

export interface PetState {
  fullness: number;
  bond: number;
  savedAt: number;
  /** Last time petting raised the bond. Missing in saves made before petting existed. */
  pettedAt?: number;
  /** Last time a game of ball raised the bond. */
  playedAt?: number;
  energy: number;
  /** Energy has been counted up to this moment. */
  energyAt: number;
  asleep: boolean;
  clean: number;
  /** Cleanliness has been counted up to this moment. */
  cleanAt: number;
  /** Last time a bath raised the bond. */
  bathedAt?: number;
  health: number;
  /** Health has been counted up to this moment. */
  healthAt: number;
  medicineAt?: number;
  coins: number;
  /** When each care action last paid coins. */
  earnedAt?: Partial<Record<string, number>>;
  /** Calendar day of the last daily bonus. */
  bonusDay?: string;
  owned: string[];
  worn: { neck?: string; head?: string };
  /** The yarn ball in use, when it is not the default one. */
  ball?: string;
  decor: string[];
  /** Running totals for badges. */
  stats?: Partial<Record<string, number>>;
  /** Badges already earned. */
  badges?: string[];
  /** Last time the kitten was teased, and how many teases came close together. */
  teasedAt?: number;
  teaseStreak?: number;
}

type Added = 'energy' | 'energyAt' | 'asleep' | 'clean' | 'cleanAt' | 'health' | 'healthAt' | 'coins' | 'owned' | 'worn' | 'decor';
type SavedPet = Omit<PetState, Added> & Partial<Pick<PetState, Added>>;

export type FeedingResult =
  | { kind: 'eaten' | 'refused'; state: PetState; message: string }
  | { kind: 'full'; message: string };

const storageKey = 'darchein:pet:v1';
const minutesPerHungerPoint = 4;
/** A bond point from petting or play needs this long since the last one of the same kind. */
const bondRest = 30_000;
const energyDrain = 3 * 60_000;
const energyRefill = 6_000;
const playCost = 4;
const tiredBelow = 15;
const dirtInterval = 5 * 60_000;
const playDirt = 6;
const healthStep = 2 * 60_000;
/** Without medicine, health only recovers this far on its own. */
const selfHealing = 60;
const sickBelow = 40;
const medicineDose = 40;
const medicineRest = 10 * 60_000;

export function loadPet(now = Date.now()): PetState {
  try {
    const raw = localStorage.getItem(storageKey);
    const saved: unknown = raw ? JSON.parse(raw) : null;
    if (isPetState(saved)) {
      // Saves from before sleep existed start rested and awake.
      return catchUp({ energy: 70, energyAt: now, asleep: false, clean: 80, cleanAt: now, health: 100, healthAt: now, coins: startingCoins, owned: [], worn: {}, decor: [], ...saved }, now);
    }
  } catch {
    // The game remains playable when browser storage is unavailable.
  }
  return { fullness: 34, bond: 0, savedAt: now, energy: 70, energyAt: now, asleep: false, clean: 80, cleanAt: now, health: 100, healthAt: now,
    coins: startingCoins, owned: [], worn: {}, decor: [], bonusDay: dayKey(now) };
}

export function savePet(state: PetState): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // The current visit continues with the in-memory state.
  }
}

export function restoreHunger(state: PetState, now = Date.now()): PetState {
  const interval = minutesPerHungerPoint * 60_000;
  const elapsed = Math.max(0, Math.floor((now - state.savedAt) / interval));
  return { ...state, fullness: Math.max(0, state.fullness - elapsed), savedAt: state.savedAt + elapsed * interval };
}

/** Energy drains while awake and refills while asleep, counted in whole points so no time is lost. */
export function restoreEnergy(state: PetState, now = Date.now()): PetState {
  const interval = state.asleep ? energyRefill : energyDrain;
  const steps = Math.max(0, Math.floor((now - state.energyAt) / interval));
  const energy = Math.min(100, Math.max(0, state.energy + (state.asleep ? steps : -steps)));
  return { ...state, energy, energyAt: state.energyAt + steps * interval };
}

/** Fur slowly gathers dust, asleep or awake. */
export function restoreClean(state: PetState, now = Date.now()): PetState {
  const steps = Math.max(0, Math.floor((now - state.cleanAt) / dirtInterval));
  return { ...state, clean: Math.max(0, state.clean - steps), cleanAt: state.cleanAt + steps * dirtInterval };
}

/** Each unmet need (hungry, dirty, exhausted) costs a point of health every step; with none, health creeps back up to 60. */
export function restoreHealth(state: PetState, now = Date.now()): PetState {
  const steps = Math.max(0, Math.floor((now - state.healthAt) / healthStep));
  if (steps === 0) return state;
  const neglect = needsUnmet(state).length;
  const health = neglect > 0
    ? Math.max(0, state.health - steps * neglect)
    : state.health < selfHealing ? Math.min(selfHealing, state.health + steps) : state.health;
  return { ...state, health, healthAt: state.healthAt + steps * healthStep };
}

export function needsUnmet(state: PetState): ('hungry' | 'dirty' | 'tired')[] {
  const needs: ('hungry' | 'dirty' | 'tired')[] = [];
  if (state.fullness < 20) needs.push('hungry');
  if (state.clean < 25) needs.push('dirty');
  if (state.energy < 10) needs.push('tired');
  return needs;
}

export function isSick(state: PetState) {
  return state.health < sickBelow;
}

export function catchUp(state: PetState, now = Date.now()): PetState {
  return restoreHealth(restoreClean(restoreEnergy(restoreHunger(state, now), now), now), now);
}

/** A reading in degrees Celsius; a cat's normal is about 38.5. */
export function temperature(state: PetState): { degrees: number; message: string } {
  const degrees = state.health < sickBelow ? 39.9 : state.health < 70 ? 39.1 : 38.5;
  const formatted = new Intl.NumberFormat('fa-IR', { minimumFractionDigits: 1 }).format(degrees);
  const message = state.health < sickBelow
    ? `دمای دارچین ${formatted} درجه‌ست. تب داره و باید دارو بخوره.`
    : state.health < 70 ? `دمای دارچین ${formatted} درجه‌ست. یه کم بی‌حاله، بیشتر مراقبش باش.` : `دمای دارچین ${formatted} درجه‌ست. سالمِ سالمه!`;
  return { degrees, message };
}

export type MedicineResult = { kind: 'given' | 'not-needed' | 'too-soon'; state: PetState; message: string };

export function giveMedicine(state: PetState, now = Date.now()): MedicineResult {
  const pet = catchUp(state, now);
  if (pet.health >= 80) return { kind: 'not-needed', state: pet, message: 'دارچین سالمه و دارو لازم نداره.' };
  const since = now - (pet.medicineAt ?? 0);
  if (since >= 0 && since < medicineRest) return { kind: 'too-soon', state: pet, message: 'دارچین تازه دارو خورده. یه کم صبر کن تا اثر کنه.' };
  return {
    kind: 'given',
    state: { ...pet, health: Math.min(100, pet.health + medicineDose), medicineAt: now },
    message: 'دارچین داروی تلخ رو خورد. حالش داره بهتر می‌شه.',
  };
}

export function bathe(state: PetState, now = Date.now()): { state: PetState; message: string } {
  const pet = { ...catchUp(state, now), clean: 100, cleanAt: now };
  if (resting(pet.bathedAt, now)) return { state: pet, message: 'دارچین دوباره تمیز و پفکی شد.' };
  return { state: { ...pet, bond: pet.bond + 1, bathedAt: now }, message: 'دارچین تمیز و پفکی شد! از حموم خوشش نمیاد، ولی از حوله چرا.' };
}

export function putToSleep(state: PetState, now = Date.now()): { state: PetState; message: string } {
  const pet = catchUp(state, now);
  return { state: { ...pet, asleep: true, energyAt: now }, message: 'دارچین زیر پتو خوابش برد. هر وقت خواستی بیدارش کن.' };
}

export function wakeUp(state: PetState, now = Date.now()): { state: PetState; message: string } {
  const pet = catchUp(state, now);
  const rested = pet.energy >= 90 ? 'سرحال و پرانرژی بیدار شد.' : 'هنوز یه کم خوابش میاد.';
  return { state: { ...pet, asleep: false, energyAt: now }, message: `دارچین کش و قوس اومد و ${rested}` };
}

export function offerFood(state: PetState, food: Food, now = Date.now()): FeedingResult {
  const hungryPet = catchUp(state, now);
  if (food.fullness === 0) return { kind: 'refused', state: hungryPet, message: food.reaction };
  if (hungryPet.fullness === 100) return { kind: 'full', message: 'دارچین سیره. وقتی دوباره گرسنه شد بهش غذا بده.' };

  return {
    kind: 'eaten',
    state: {
      ...hungryPet,
      fullness: Math.min(100, hungryPet.fullness + food.fullness),
      bond: hungryPet.bond + food.bond,
      savedAt: now,
    },
    message: food.reaction,
  };
}

export function strokePet(state: PetState, now = Date.now()): { state: PetState; message: string; sulking?: boolean } {
  const pet = catchUp(state, now);
  if (resting(pet.teasedAt, now)) {
    return { state: pet, message: 'دارچین هنوز ازت قهره. یه کم صبر کن.', sulking: true };
  }
  if (resting(pet.pettedAt, now)) {
    return { state: pet, message: 'دارچین هنوز از نوازش قبلی داره خرخر می‌کنه.' };
  }
  return {
    state: { ...pet, bond: pet.bond + 1, pettedAt: now },
    message: 'دارچین سرش رو به دستت تکیه داد و خرخر کرد.',
  };
}

export type Tease = 'tail' | 'blow' | 'poke';

/** Teasing costs two bond points and leaves the kitten sulking for a while; it never pays coins. */
export function teasePet(state: PetState, now = Date.now()): { state: PetState; kind: Tease; again: boolean; message: string } {
  const pet = catchUp(state, now);
  const since = now - (pet.teasedAt ?? 0);
  const streak = since >= 0 && since < 60_000 ? (pet.teaseStreak ?? 0) + 1 : 1;
  const kinds: Tease[] = ['tail', 'blow', 'poke'];
  const kind = kinds[Math.floor(Math.random() * kinds.length)] ?? 'tail';
  return {
    state: { ...pet, bond: Math.max(0, pet.bond - 2), teasedAt: now, teaseStreak: streak },
    kind,
    again: streak >= 2,
    message: 'دارچین ازت دلخور شد و صمیمیت کم شد.',
  };
}

export type PlayResult = { kind: 'played' | 'tired' | 'sick'; state: PetState; message: string };

export function playBall(state: PetState, now = Date.now()): PlayResult {
  const pet = catchUp(state, now);
  if (isSick(pet)) {
    return { kind: 'sick', state: pet, message: 'دارچین مریضه و حال بازی نداره. ببرش اتاق خواب و بهش دارو بده.' };
  }
  if (pet.energy < tiredBelow) {
    return { kind: 'tired', state: pet, message: 'دارچین خیلی خسته‌ست و حال بازی نداره. ببرش اتاق خواب تا بخوابه.' };
  }
  const tired = { ...pet, energy: pet.energy - playCost, clean: Math.max(0, pet.clean - playDirt) };
  if (resting(pet.playedAt, now)) {
    return { kind: 'played', state: tired, message: 'دارچین توپ رو برگردوند. یه کم دیگه باز هم بازی می‌کنه.' };
  }
  return {
    kind: 'played',
    state: { ...tired, bond: pet.bond + 1, playedAt: now },
    message: 'دارچین پرید، توپ رو گرفت و برات برگردوند!',
  };
}

function resting(last: number | undefined, now: number) {
  const since = now - (last ?? 0);
  return since >= 0 && since < bondRest;
}

function isPetState(value: unknown): value is SavedPet {
  return typeof value === 'object' && value !== null
    && 'fullness' in value && typeof value.fullness === 'number'
    && Number.isInteger(value.fullness) && value.fullness >= 0 && value.fullness <= 100
    && 'bond' in value && typeof value.bond === 'number'
    && Number.isSafeInteger(value.bond) && value.bond >= 0
    && 'savedAt' in value && typeof value.savedAt === 'number'
    && Number.isFinite(value.savedAt) && value.savedAt > 0
    && optionalTime(value, 'pettedAt') && optionalTime(value, 'playedAt') && optionalTime(value, 'energyAt')
    && optionalTime(value, 'cleanAt') && optionalTime(value, 'bathedAt')
    && optionalTime(value, 'healthAt') && optionalTime(value, 'medicineAt') && optionalTime(value, 'teasedAt')
    && (!('teaseStreak' in value) || (Number.isSafeInteger(value.teaseStreak) && (value.teaseStreak as number) >= 0))
    && (!('health' in value) || (Number.isInteger(value.health) && (value.health as number) >= 0 && (value.health as number) <= 100))
    && ('health' in value) === ('healthAt' in value)
    && validShop(value)
    && (!('clean' in value) || (Number.isInteger(value.clean) && (value.clean as number) >= 0 && (value.clean as number) <= 100))
    && ('clean' in value) === ('cleanAt' in value)
    && (!('energy' in value) || (Number.isInteger(value.energy) && (value.energy as number) >= 0 && (value.energy as number) <= 100))
    && (!('asleep' in value) || typeof value.asleep === 'boolean')
    && ('energy' in value) === ('energyAt' in value);
}

const knownItems = new Set(catalog.map((entry) => entry.id));

/** Shop fields are optional for older saves; when present they must only name real items. */
function validShop(value: object) {
  const v = value as Record<string, unknown>;
  const ids = (list: unknown) => Array.isArray(list) && list.every((id) => typeof id === 'string' && knownItems.has(id));
  return (v.coins === undefined || (Number.isSafeInteger(v.coins) && (v.coins as number) >= 0))
    && (v.owned === undefined || ids(v.owned))
    && (v.decor === undefined || ids(v.decor))
    && (v.ball === undefined || (typeof v.ball === 'string' && knownItems.has(v.ball)))
    && (v.bonusDay === undefined || typeof v.bonusDay === 'string')
    && (v.badges === undefined || (Array.isArray(v.badges) && v.badges.every((id) => typeof id === 'string')))
    && (v.stats === undefined || (typeof v.stats === 'object' && v.stats !== null
      && Object.values(v.stats).every((n) => Number.isSafeInteger(n) && (n as number) >= 0)))
    && (v.earnedAt === undefined || (typeof v.earnedAt === 'object' && v.earnedAt !== null
      && Object.values(v.earnedAt).every((t) => typeof t === 'number' && Number.isFinite(t))))
    && (v.worn === undefined || (typeof v.worn === 'object' && v.worn !== null
      && Object.values(v.worn).every((id) => id === undefined || (typeof id === 'string' && knownItems.has(id)))));
}

function optionalTime(value: object, key: 'pettedAt' | 'playedAt' | 'energyAt' | 'cleanAt' | 'bathedAt' | 'healthAt' | 'medicineAt' | 'teasedAt') {
  if (!(key in value)) return true;
  const time: unknown = (value as Record<string, unknown>)[key];
  return typeof time === 'number' && Number.isFinite(time);
}
