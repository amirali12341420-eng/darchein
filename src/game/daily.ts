/**
 * Three small tasks a day and a streak for days when all three were done.
 * Kept apart from the pet's save, under its own key.
 */
import { dayKey } from './shop';

export type DailyAction = 'pet' | 'feed' | 'ball' | 'bath' | 'sleep' | 'guessHit' | 'laser' | 'fish' | 'photo' | 'talk';

export interface Task {
  id: string;
  label: string;
  action: DailyAction;
  goal: number;
}

/** Proposed rules, waiting for the owner's approval. */
export const taskReward = 10;
export const streakStep = 10;
export const streakCap = 7;

const pool: readonly Task[] = [
  { id: 'pet3', label: 'سه بار نازش کن', action: 'pet', goal: 3 },
  { id: 'feed2', label: 'دو بار بهش غذا بده', action: 'feed', goal: 2 },
  { id: 'ball2', label: 'دو بار باهاش توپ‌بازی کن', action: 'ball', goal: 2 },
  { id: 'bath1', label: 'حمومش کن', action: 'bath', goal: 1 },
  { id: 'sleep1', label: 'بخوابونش', action: 'sleep', goal: 1 },
  { id: 'guess3', label: 'توی گل یا پوچ ۳ بار درست حدس بزن', action: 'guessHit', goal: 3 },
  { id: 'laser1', label: 'یه دور لیزربازی کن', action: 'laser', goal: 1 },
  { id: 'fish10', label: 'توی ماهی‌گیری ۱۰ ماهی بگیر', action: 'fish', goal: 10 },
  { id: 'photo1', label: 'یه عکس یادگاری بگیر', action: 'photo', goal: 1 },
  { id: 'talk1', label: 'باهاش حرف بزن تا صدات رو تکرار کنه', action: 'talk', goal: 1 },
];

interface DailyState {
  day: string;
  counts: Partial<Record<DailyAction, number>>;
  done: string[];
  streak: number;
  /** The last day all three tasks were finished. */
  fullDay: string;
}

const storageKey = 'darchein:daily:v1';

function load(): DailyState {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as DailyState | null;
    if (saved && typeof saved.day === 'string' && Array.isArray(saved.done)) return saved;
  } catch {
    // start fresh
  }
  return { day: '', counts: {}, done: [], streak: 0, fullDay: '' };
}

function save(daily: DailyState) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(daily));
  } catch {
    // this visit keeps it in memory
  }
}

function yesterday(now: number) {
  return dayKey(now - 86_400_000);
}

/** Today's state, rolled over to a new day when the date changed. A missed day ends the streak. */
function today(now = Date.now()): DailyState {
  const daily = load();
  const key = dayKey(now);
  if (daily.day === key) return daily;
  const kept = daily.fullDay === yesterday(now) || daily.fullDay === key ? daily.streak : 0;
  const fresh = { day: key, counts: {}, done: [], streak: kept, fullDay: daily.fullDay };
  save(fresh);
  return fresh;
}

/** The same three tasks all day, picked from the date so they change every day. */
export function tasksFor(now = Date.now()): Task[] {
  const key = dayKey(now);
  // FNV-1a over the date, then xorshift, so neighbouring days get unrelated picks
  let seed = 2166136261;
  for (const ch of key) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
  const next = () => {
    seed ^= seed << 13; seed >>>= 0;
    seed ^= seed >>> 17;
    seed ^= seed << 5; seed >>>= 0;
    return seed;
  };
  for (let i = 0; i < 4; i++) next();
  const picked: Task[] = [];
  const left = [...pool];
  while (picked.length < 3 && left.length) picked.push(left.splice(next() % left.length, 1)[0]!);
  return picked;
}

export interface DailyView {
  tasks: { task: Task; value: number; done: boolean }[];
  streak: number;
  allDone: boolean;
}

export function dailyView(now = Date.now()): DailyView {
  const daily = today(now);
  const tasks = tasksFor(now).map((task) => ({ task, value: Math.min(task.goal, daily.counts[task.action] ?? 0), done: daily.done.includes(task.id) }));
  return { tasks, streak: daily.streak, allDone: tasks.every((t) => t.done) };
}

export interface DailyResult {
  finished: Task[];
  coins: number;
  /** Set when this finished the third task: the new streak length and its bonus. */
  streak?: { days: number; bonus: number };
}

/** Counts an action; returns the tasks it finished and the coins they pay. */
export function recordDaily(action: DailyAction, by = 1, now = Date.now()): DailyResult {
  const daily = today(now);
  daily.counts[action] = (daily.counts[action] ?? 0) + by;
  const finished = tasksFor(now).filter((task) => !daily.done.includes(task.id) && (daily.counts[task.action] ?? 0) >= task.goal);
  daily.done.push(...finished.map((task) => task.id));
  let coins = finished.length * taskReward;
  let streak: DailyResult['streak'];
  if (finished.length > 0 && daily.done.length >= 3 && daily.fullDay !== daily.day) {
    daily.streak += 1;
    daily.fullDay = daily.day;
    const bonus = Math.min(daily.streak, streakCap) * streakStep;
    coins += bonus;
    streak = { days: daily.streak, bonus };
  }
  save(daily);
  return { finished, coins, streak };
}
