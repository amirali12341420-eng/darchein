/**
 * The daily reward chest: opened on the first visit of each day, paying more for each day in a row.
 * It replaces the flat daily bonus. Kept under its own key, apart from the pet's save.
 */
import { dayKey } from './shop';

/** Rules proposed to the owner, waiting for approval: coins for day 1 to 7 in a row, then the week repeats. */
export const chestRewards = [20, 25, 30, 35, 40, 50, 70] as const;

const storageKey = 'darchein:chest:v1';

interface ChestState {
  /** The last day the chest was opened. */
  day: string;
  /** Which day of the week-long run that was, 1 to 7. */
  run: number;
}

function load(): ChestState {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as ChestState | null;
    if (saved && typeof saved.day === 'string' && Number.isInteger(saved.run)) return saved;
  } catch {
    // never opened
  }
  return { day: '', run: 0 };
}

/** Today's place in the run and its reward, or null when today's chest is already open. */
export function chestToday(now = Date.now()): { run: number; coins: number } | null {
  const saved = load();
  const today = dayKey(now);
  if (saved.day === today) return null;
  const continued = saved.day === dayKey(now - 86_400_000);
  const run = continued ? (saved.run % chestRewards.length) + 1 : 1;
  return { run, coins: chestRewards[run - 1]! };
}

export function openChest(now = Date.now()): { run: number; coins: number } | null {
  const today = chestToday(now);
  if (!today) return null;
  try {
    localStorage.setItem(storageKey, JSON.stringify({ day: dayKey(now), run: today.run }));
  } catch {
    // this visit only
  }
  return today;
}
