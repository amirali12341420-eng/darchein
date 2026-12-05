/** The pet's name lives apart from its care state, so renaming never touches the save that keeps it alive. */
const storageKey = 'darchein:profile:v1';
export const defaultName = 'دارچین';
export const nameSuggestions = ['دارچین', 'نارنگی', 'پشمک', 'فندق', 'گلوله'];
const maxLength = 14;

export interface Profile {
  name: string;
  createdAt: number;
}

export function loadProfile(): Profile | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (typeof saved === 'object' && saved !== null && 'name' in saved && typeof saved.name === 'string'
      && 'createdAt' in saved && typeof saved.createdAt === 'number' && cleanName(saved.name) === saved.name) {
      return { name: saved.name, createdAt: saved.createdAt };
    }
  } catch {
    // An unreadable profile is treated as a first visit.
  }
  return null;
}

export function saveProfile(profile: Profile): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(profile));
  } catch {
    // The name still applies for this visit.
  }
}

/** Trimmed, single-spaced and short enough for the header; empty means "not a usable name". */
export function cleanName(raw: string): string {
  const name = raw.replace(/\s+/g, ' ').trim();
  return [...name].length <= maxLength ? name : '';
}

export const nameLimit = maxLength;
