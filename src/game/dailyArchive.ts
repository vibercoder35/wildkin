import { getDailySetup, type DailySetup } from './daily';
import { shiftDateKey } from './records';
import { getUtcDateKey } from './seed';
import type { DailyResult, StartRunOptions } from './types';

/** Number of past UTC days kept in the Daily archive. */
export const DAILY_ARCHIVE_DAYS = 7;

export interface DailyArchiveEntry {
  date: string;
  setup: DailySetup;
  result: DailyResult | null;
  played: boolean;
}

/**
 * The last 7 completed UTC days, newest first. Each entry uses that date's fixed
 * Daily Spire starter, Oath, rule and shared seed.
 */
export function getDailyArchive(
  todayKey: string = getUtcDateKey(),
  results?: Record<string, DailyResult>,
): DailyArchiveEntry[] {
  const out: DailyArchiveEntry[] = [];
  for (let offset = 1; offset <= DAILY_ARCHIVE_DAYS; offset += 1) {
    const date = shiftDateKey(todayKey, -offset);
    const setup = getDailySetup(date);
    const result = results?.[date] ?? null;
    out.push({ date, setup, result, played: Boolean(result) });
  }
  return out;
}

/** Start options for an archive replay. Archive runs are always unscored practice. */
export function getDailyArchiveOptions(entry: DailyArchiveEntry): StartRunOptions {
  return {
    seed: entry.setup.seed,
    oath: entry.setup.oath,
    isDaily: true,
    dailyDate: entry.date,
    dailyPractice: true,
    dailyArchive: true,
    challengeId: null,
    loadout: 'classic',
  };
}
