import { MONSTERS } from '../data/monsters';
import { getChallenge } from './challenges';
import { GAUNTLET_ROUNDS, formatGauntletLogShareText } from './gauntlet';
import { getStarterLoadout } from './loadouts';
import { formatShareText, getUtcDateKey } from './seed';
import type { DailyResult, RunLogEntry } from './types';

/** Climb log keeps this many recent runs. */
export const RUN_HISTORY_LIMIT = 30;
/** Best result per seed keeps this many recent seeds. */
export const SEED_RECORD_LIMIT = 100;
/** Daily history keeps this many UTC days. */
export const DAILY_HISTORY_LIMIT = 60;

const DAY_MS = 86_400_000;
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** UTC milliseconds for a YYYY-MM-DD key, or null for an invalid date. */
export function dateKeyToMs(key: string): number | null {
  if (!DATE_KEY_PATTERN.test(key)) return null;
  const [year, month, day] = key.split('-').map(Number);
  const ms = Date.UTC(year, month - 1, day);
  const date = new Date(ms);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return ms;
}

/** Shift a date key by whole UTC days. Invalid keys are returned unchanged. */
export function shiftDateKey(key: string, deltaDays: number): string {
  const ms = dateKeyToMs(key);
  if (ms === null) return key;
  return new Date(ms + deltaDays * DAY_MS).toISOString().slice(0, 10);
}

export interface DailyStreakSummary {
  /** Consecutive days up to today (or yesterday when today is not played yet). */
  current: number;
  /** Longest consecutive streak in the stored history. */
  best: number;
  /** Number of stored days with a result. */
  played: number;
  /** Stored days with a Warden win. */
  won: number;
}

/** Daily Spire streak summary from stored UTC date results. */
export function getDailyStreak(
  results: Record<string, DailyResult> | undefined,
  todayKey: string = getUtcDateKey(),
): DailyStreakSummary {
  const validKeys = Object.keys(results ?? {})
    .filter((key) => dateKeyToMs(key) !== null && Boolean(results?.[key]))
    .sort();
  const playedSet = new Set(validKeys);

  let current = 0;
  let cursor = playedSet.has(todayKey) ? todayKey : shiftDateKey(todayKey, -1);
  while (playedSet.has(cursor)) {
    current += 1;
    cursor = shiftDateKey(cursor, -1);
  }

  let best = 0;
  let run = 0;
  let previousMs: number | null = null;
  for (const key of validKeys) {
    const ms = dateKeyToMs(key);
    if (ms === null) continue;
    run = previousMs !== null && Math.round((ms - previousMs) / DAY_MS) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previousMs = ms;
  }

  const won = validKeys.filter((key) => results?.[key]?.won).length;
  return { current, best, played: validKeys.length, won };
}

export interface DailyCalendarDay {
  date: string;
  result: DailyResult | null;
}

/** Oldest-to-newest Daily Spire calendar for the last `days` UTC days (including today). */
export function getDailyCalendar(
  results: Record<string, DailyResult> | undefined,
  todayKey: string = getUtcDateKey(),
  days = 14,
): DailyCalendarDay[] {
  const count = Math.max(1, Math.floor(days));
  const out: DailyCalendarDay[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = shiftDateKey(todayKey, -offset);
    out.push({ date, result: results?.[date] ?? null });
  }
  return out;
}

/** Short outcome label for a climb log row. */
export function formatLogOutcome(entry: Pick<RunLogEntry, 'won' | 'floor' | 'summitLeg' | 'gauntlet'>): string {
  if (entry.gauntlet) {
    const cleared = Math.max(0, Math.min(GAUNTLET_ROUNDS, entry.floor));
    return entry.won ? 'Gauntlet cleared' : `Gauntlet · ${cleared}/${GAUNTLET_ROUNDS} Wardens`;
  }
  const leg = entry.summitLeg ?? 0;
  if (leg > 0) return entry.won ? `Summit ${leg} cleared` : `Summit ${leg} · Floor ${entry.floor}`;
  return entry.won ? 'Victory' : `Floor ${entry.floor}`;
}

/** Share text for a climb log row, matching the result screen format. */
export function formatRunLogShareText(entry: RunLogEntry): string {
  if (entry.gauntlet) return formatGauntletLogShareText(entry);
  return formatShareText({
    starterName: MONSTERS[entry.starterId]?.name ?? entry.starterId,
    seed: entry.seed,
    score: entry.score,
    floor: entry.floor,
    won: entry.won,
    oath: entry.oath,
    isDaily: entry.isDaily,
    dailyDate: entry.dailyDate,
    summitLeg: entry.summitLeg,
    assisted: entry.assisted,
    dailyPractice: entry.dailyPractice,
    challengeName: getChallenge(entry.challengeId)?.name,
    loadoutName:
      entry.starterLoadout === 'alternate' ? getStarterLoadout(entry.starterId, 'alternate').name : undefined,
  });
}
