import { catchUp, isSick, type PetState } from './feeding';

/** Rules for the laser and fish games. Proposed values, waiting for the owner's approval. */
export const games = {
  laser: { seconds: 20, energy: 3, coins: (catches: number) => Math.min(catches, 8), bondAt: 1 },
  fish: { seconds: 30, energy: 3, coins: (score: number) => Math.min(Math.floor(score / 2), 15), bondAt: 10 },
} as const;

export type GameName = keyof typeof games;

const tiredBelow = 15;

export function canPlayGame(state: PetState, now = Date.now()): { ok: boolean; state: PetState; message: string } {
  const pet = catchUp(state, now);
  if (pet.asleep) return { ok: false, state: pet, message: 'دارچین خوابه. بعداً باهاش بازی کن.' };
  if (isSick(pet)) return { ok: false, state: pet, message: 'دارچین مریضه و حال بازی نداره. ببرش اتاق خواب و بهش دارو بده.' };
  if (pet.energy < tiredBelow) return { ok: false, state: pet, message: 'دارچین خیلی خسته‌ست. ببرش اتاق خواب تا بخوابه.' };
  return { ok: true, state: pet, message: '' };
}

/** What a finished game pays: coins by score, a bond point for a good round, and a little energy spent. */
export function finishGame(state: PetState, game: GameName, score: number): { state: PetState; coins: number; bond: number } {
  const rules = games[game];
  const coins = rules.coins(score);
  const bond = score >= rules.bondAt ? 1 : 0;
  return {
    state: { ...state, coins: state.coins + coins, bond: state.bond + bond, energy: Math.max(0, state.energy - rules.energy) },
    coins,
    bond,
  };
}
