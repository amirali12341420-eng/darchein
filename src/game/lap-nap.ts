import { restoreEnergy, type PetState } from './feeding';

const storageKey = 'darchein:lap-nap:v1';
const energyThreshold = 30;
const bondThreshold = 20;
const idleMinimum = 10_000;
const cooldown = 20 * 60_000;
export const lapNapDuration = 3 * 60_000;
export const lapNapCaption = 'چرت روی پا';
let lastNapThisVisit: number | null = null;

export function canLapNap(pet: PetState, room: string, lastActivity: number, now: number, lastNapAt = readLastNap()) {
  return (room === 'kitchen' || room === 'bedroom')
    && !pet.asleep
    && pet.energy < energyThreshold
    && pet.bond >= bondThreshold
    && now - lastActivity >= idleMinimum
    && (lastNapAt === null || now - lastNapAt >= cooldown);
}

function readLastNap(): number | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (typeof saved === 'number' && Number.isFinite(saved) && saved > 0) {
      return Math.max(lastNapThisVisit ?? 0, saved);
    }
  } catch {
    // The game can still run when storage is disabled.
  }
  return lastNapThisVisit;
}

export function recordLapNap(now: number) {
  lastNapThisVisit = now;
  try {
    localStorage.setItem(storageKey, JSON.stringify(now));
  } catch {
    // The in-memory timestamp covers this visit when storage is unavailable.
  }
}

/** Reuse bed sleep's refill rate without saving the state as asleep in bed. */
export function refillLapNapEnergy(pet: PetState, startedAt: number, now: number) {
  const { energy, energyAt } = restoreEnergy(
    { ...pet, asleep: true, energyAt: Math.max(pet.energyAt, startedAt) },
    Math.min(now, startedAt + lapNapDuration),
  );
  return { ...pet, energy, energyAt };
}
