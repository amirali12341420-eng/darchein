import type { PetState } from './feeding';
import { catalog } from './shop';

/** Things the game counts so badges can be earned. */
export type Stat = 'fed' | 'ball' | 'wand' | 'slept' | 'bathed' | 'medicine' | 'days';

export interface Badge {
  id: string;
  title: string;
  description: string;
  /** Position of the badge's art in the badge sheet. */
  icon: number;
  progress: (state: PetState) => { value: number; goal: number };
}

const stat = (name: Stat, goal: number) => (state: PetState) => ({ value: state.stats?.[name] ?? 0, goal });

export const badges: readonly Badge[] = [
  { id: 'first-bite', title: 'اولین لقمه', description: 'اولین بار به دارچین غذا بده.', icon: 0, progress: stat('fed', 1) },
  { id: 'friend', title: 'دوست صمیمی', description: 'صمیمیت دارچین رو به ۲۰ برسون.', icon: 1, progress: (s) => ({ value: s.bond, goal: 20 }) },
  { id: 'bestie', title: 'یار همیشگی', description: 'صمیمیت دارچین رو به ۵۰ برسون.', icon: 2, progress: (s) => ({ value: s.bond, goal: 50 }) },
  { id: 'ball-player', title: 'توپ‌باز', description: '۱۰ بار با دارچین توپ‌بازی کن.', icon: 3, progress: stat('ball', 10) },
  { id: 'feather-hunter', title: 'شکارچی پَر', description: '۵ بار با چوب پَر بازی کن.', icon: 4, progress: stat('wand', 5) },
  { id: 'sweet-dreams', title: 'خواب ناز', description: '۳ بار دارچین رو بخوابون.', icon: 5, progress: stat('slept', 3) },
  { id: 'squeaky-clean', title: 'پیشی تمیز', description: '۳ بار دارچین رو حموم کن.', icon: 6, progress: stat('bathed', 3) },
  { id: 'kind-nurse', title: 'پرستار مهربون', description: 'وقتی دارچین مریضه بهش دارو بده.', icon: 7, progress: stat('medicine', 1) },
  { id: 'stylish', title: 'خوش‌تیپ', description: 'یه چیز از فروشگاه تن دارچین کن.', icon: 8,
    progress: (s) => ({ value: s.worn.neck || s.worn.head ? 1 : 0, goal: 1 }) },
  { id: 'collector', title: 'کلکسیونر', description: 'همهٔ کالاهای فروشگاه رو بخر.', icon: 9, progress: (s) => ({ value: s.owned.length, goal: catalog.length }) },
  { id: 'week-together', title: 'یک هفته با هم', description: '۷ روز مختلف به دارچین سر بزن.', icon: 10, progress: stat('days', 7) },
  { id: 'glutton', title: 'شکمو', description: '۲۵ بار به دارچین غذا بده.', icon: 11, progress: stat('fed', 25) },
];

export const badgeReward = 10;

export function count(state: PetState, name: Stat, by = 1): PetState {
  return { ...state, stats: { ...state.stats, [name]: (state.stats?.[name] ?? 0) + by } };
}

/** Unlocks every badge whose goal is now met, paying its reward once. */
export function checkBadges(state: PetState): { state: PetState; unlocked: Badge[] } {
  const have = new Set(state.badges ?? []);
  const unlocked = badges.filter((badge) => {
    if (have.has(badge.id)) return false;
    const { value, goal } = badge.progress(state);
    return value >= goal;
  });
  if (unlocked.length === 0) return { state, unlocked };
  return {
    state: { ...state, badges: [...have, ...unlocked.map((b) => b.id)], coins: state.coins + unlocked.length * badgeReward },
    unlocked,
  };
}
