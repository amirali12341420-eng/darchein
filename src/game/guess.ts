import { catchUp, isSick, type PetState } from './feeding';

/**
 * «گل یا پوچ»: the kitten hides a flower in one front paw and the player guesses which.
 * Paws are named by the side of the screen they are on, not the kitten's own left and right.
 */
export type Paw = 'left' | 'right';

export const rounds = 5;
export const coinsPerHit = 2;

export interface GuessGame {
  round: number;
  hits: number;
  flower: Paw;
}

export function canPlay(state: PetState, now = Date.now()): { ok: boolean; state: PetState; message: string } {
  const pet = catchUp(state, now);
  if (pet.asleep) return { ok: false, state: pet, message: 'دارچین خوابه. بعداً باهاش گل یا پوچ بازی کن.' };
  if (isSick(pet)) return { ok: false, state: pet, message: 'دارچین مریضه و حال بازی نداره. ببرش اتاق خواب و بهش دارو بده.' };
  return { ok: true, state: pet, message: '' };
}

export function hide(random = Math.random): Paw {
  return random() < 0.5 ? 'left' : 'right';
}

export function startGame(random = Math.random): GuessGame {
  return { round: 1, hits: 0, flower: hide(random) };
}

/** A right guess pays two coins straight away, so leaving early keeps what was won. */
export function guess(game: GuessGame, state: PetState, paw: Paw): { game: GuessGame; state: PetState; hit: boolean; over: boolean } {
  const hit = paw === game.flower;
  const played = { ...game, hits: game.hits + (hit ? 1 : 0) };
  const paid = hit ? { ...state, coins: state.coins + coinsPerHit } : state;
  return { game: played, state: paid, hit, over: game.round >= rounds };
}

export function nextRound(game: GuessGame, random = Math.random): GuessGame {
  return { ...game, round: game.round + 1, flower: hide(random) };
}

/** Finishing all five rounds gives one bond point, whatever the score. */
export function finishGame(state: PetState): PetState {
  return { ...state, bond: state.bond + 1 };
}

const persianDigits = '۰۱۲۳۴۵۶۷۸۹';
export function faNumber(n: number) {
  return String(n).replace(/\d/g, (d) => persianDigits[Number(d)] ?? d);
}

export function scoreText(game: GuessGame) {
  return `${faNumber(game.hits)} از ${faNumber(rounds)}`;
}
