/**
 * The golden needle: once a day the player stops a spinning needle; the closer to the gold zone, the more coins.
 * A test of timing, not luck. Kept under its own key, apart from the pet's save.
 */
import { dayKey } from './shop';

/** Rules proposed to the owner, waiting for approval. */
export const needleRules = { gold: 30, silver: 15, miss: 5, goldWidth: 36, silverWidth: 30, degreesPerSecond: 240 } as const;

const storageKey = 'darchein:needle:v1';

export function needlePlayedToday(now = Date.now()) {
  try {
    return localStorage.getItem(storageKey) === dayKey(now);
  } catch {
    return false;
  }
}

/** The gold zone's centre in degrees, chosen fresh for each try. */
export function goldCentre(random = Math.random) {
  return Math.round(random() * 360);
}

/** How the stop scored: the gold zone, the silver bands on either side of it, or a miss. */
export function scoreStop(angle: number, centre: number): { zone: 'gold' | 'silver' | 'miss'; coins: number } {
  const off = Math.abs(((angle - centre + 540) % 360) - 180);
  if (off <= needleRules.goldWidth / 2) return { zone: 'gold', coins: needleRules.gold };
  if (off <= needleRules.goldWidth / 2 + needleRules.silverWidth) return { zone: 'silver', coins: needleRules.silver };
  return { zone: 'miss', coins: needleRules.miss };
}

export function markNeedlePlayed(now = Date.now()) {
  try {
    localStorage.setItem(storageKey, dayKey(now));
  } catch {
    // this visit only
  }
}
