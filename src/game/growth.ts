/**
 * Darchein grows up as she is cared for: feeding counts most. Each stage makes her a little bigger.
 * Kept under its own key, apart from the pet's save.
 */
export const growthStages = [
  { name: 'بچه‌گربه', at: 0, size: 1 },
  { name: 'گربهٔ کوچولو', at: 40, size: 1.07 },
  { name: 'گربهٔ نوجوون', at: 110, size: 1.14 },
  { name: 'گربهٔ بالغ', at: 220, size: 1.22 },
] as const;

/** Growth points for each kind of care; feeding grows her fastest. */
export const growthFor = { feed: 5, pet: 1, ball: 1, wand: 1, bath: 2, sleep: 1, wish: 3, task: 2, game: 1 } as const;
export type GrowthAction = keyof typeof growthFor;

const storageKey = 'darchein:growth:v1';

export function growthPoints(): number {
  try {
    return Number(JSON.parse(localStorage.getItem(storageKey) ?? '{"points":0}').points) || 0;
  } catch {
    return 0;
  }
}

export function stageOf(points: number) {
  let stage = 0;
  growthStages.forEach((s, i) => { if (points >= s.at) stage = i; });
  return stage;
}

/** Adds growth; returns the new stage when she has just grown into it. */
export function grow(action: GrowthAction): { points: number; stage: number; grew: boolean } {
  const before = growthPoints();
  const points = before + growthFor[action];
  try {
    localStorage.setItem(storageKey, JSON.stringify({ points }));
  } catch {
    // this visit only
  }
  const stage = stageOf(points);
  return { points, stage, grew: stage > stageOf(before) };
}

/** Progress toward the next stage, 0 to 1 (1 when fully grown). */
export function growthProgress(points = growthPoints()) {
  const stage = stageOf(points);
  const next = growthStages[stage + 1];
  if (!next) return 1;
  const from = growthStages[stage]!.at;
  return (points - from) / (next.at - from);
}
