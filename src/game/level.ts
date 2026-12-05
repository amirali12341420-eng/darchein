/**
 * Darchein's level: XP from care and play, a small coin reward at each new level,
 * and the counters the profile card shows. Kept under its own key, apart from the pet's save.
 */

/** Rules proposed to the owner, waiting for approval. */
export const xpFor = {
  care: 10,       // a care action that paid coins (pet, feed, ball, wand, bath, wake)
  guessHit: 4,    // each right guess in «گل یا پوچ»
  gameCoin: 2,    // each coin won in the laser or fish game
  task: 15,       // each finished daily task
  badge: 25,      // each new badge
} as const;
export const levelReward = 20;

/** XP needed to go from `level` to the next one: 100, 150, 200, … */
export function xpToNext(level: number) {
  return 100 + (level - 1) * 50;
}

interface LevelState {
  level: number;
  xp: number;
  /** The day the player first met the kitten, for “days together”. */
  since: number;
  petted: number;
}

const storageKey = 'darchein:level:v1';

export function loadLevel(now = Date.now()): LevelState {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as LevelState | null;
    if (saved && Number.isFinite(saved.level) && Number.isFinite(saved.xp)) return { ...saved, petted: saved.petted ?? 0, since: saved.since ?? now };
  } catch {
    // start fresh
  }
  const fresh = { level: 1, xp: 0, since: now, petted: 0 };
  save(fresh);
  return fresh;
}

function save(state: LevelState) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // this visit keeps it in memory
  }
}

/** Adds XP; returns the levels gained (usually none) so the page can celebrate and pay the reward. */
export function addXp(amount: number): { state: LevelState; gained: number[] } {
  const state = loadLevel();
  if (amount <= 0) return { state, gained: [] };
  state.xp += amount;
  const gained: number[] = [];
  while (state.xp >= xpToNext(state.level)) {
    state.xp -= xpToNext(state.level);
    state.level += 1;
    gained.push(state.level);
  }
  save(state);
  return { state, gained };
}

export function countPet() {
  const state = loadLevel();
  state.petted += 1;
  save(state);
}

export function daysTogether(now = Date.now()) {
  const since = loadLevel(now).since;
  return Math.max(1, Math.floor((now - since) / 86_400_000) + 1);
}
