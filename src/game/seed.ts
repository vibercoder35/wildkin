import { oathRoman } from './oath';
import type { AssistOptions, StarterLoadoutId, StartRunOptions } from './types';

/**
 * Seed codes are base-36 numbers (1–7 letters or digits), shown in uppercase.
 * Example: seed 123456789 shows as "21I3V9"; seed 70781330975 shows as "WILDKIN".
 */
export const DAILY_SEED_PREFIX = 'wildkin-daily:';

/** Largest seed a 7-character base-36 code can hold: "ZZZZZZZ". */
export const MAX_SEED = 36 ** 7 - 1;

/** Public preview URL of the game, added to shared results. */
export const PLAY_URL = 'https://wildkin-d17iwz-preview.freebuff.site';

/** True when a value is a whole-number seed in the 1–7 character code range. */
export function isValidSeed(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= MAX_SEED;
}

export function formatSeed(seed: number): string {
  const safe = isValidSeed(seed) ? seed : 0;
  return safe.toString(36).toUpperCase();
}

/** Parse a seed code. Returns null when the text is not a valid 1–7 character base-36 code. */
export function parseSeed(raw: string): number | null {
  const cleaned = raw.trim().replace(/^#/, '').toUpperCase();
  if (!/^[0-9A-Z]{1,7}$/.test(cleaned)) return null;
  const value = parseInt(cleaned, 36);
  if (!isValidSeed(value)) return null;
  return value;
}

/** FNV-1a 32-bit string hash. */
export function hashString(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** UTC date key (YYYY-MM-DD). Every player gets the same Daily Spire seed on the same UTC day. */
export function getUtcDateKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function getDailySeed(date: Date = new Date()): { dateKey: string; seed: number } {
  const dateKey = getUtcDateKey(date);
  return { dateKey, seed: hashString(DAILY_SEED_PREFIX + dateKey) };
}

/** Milliseconds from `now` until the next UTC midnight (at least 1 ms). */
export function msUntilNextUtcMidnight(now: Date = new Date()): number {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return Math.max(1, next - now.getTime());
}

/** Fresh random uint32 seed. Uses crypto when available. */
export function randomSeed(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buffer = new Uint32Array(1);
    crypto.getRandomValues(buffer);
    return buffer[0] >>> 0;
  }
  return Math.floor(Math.random() * 0x100000000) >>> 0;
}

export interface ShareResultInput {
  starterName: string;
  seed: number;
  score: number;
  floor: number;
  won: boolean;
  oath?: number;
  isDaily?: boolean;
  dailyDate?: string;
  /** Summit leg number when the run went past the base Spire (0 or omitted = base Spire). */
  summitLeg?: number;
  /** True for an unscored Assisted run. */
  assisted?: boolean;
  /** True for an unscored Daily practice or archive run. */
  dailyPractice?: boolean;
  /** Optional challenge name, included when the run used a challenge twist. */
  challengeName?: string;
  /** Alternate starter deck name, included only when a non-classic deck was used. */
  loadoutName?: string;
}

/** Short result text for sharing, followed by a play link. */
export function formatShareText(input: ShareResultInput): string {
  const summitLeg = input.summitLeg && input.summitLeg > 0 ? Math.floor(input.summitLeg) : 0;
  const outcome =
    summitLeg > 0
      ? input.won
        ? `Summit ${summitLeg} WIN`
        : `Summit ${summitLeg} · Floor ${input.floor}`
      : input.won
        ? 'WIN'
        : `Floor ${input.floor}`;
  const oath = input.oath && input.oath > 0 ? ` (Oath ${oathRoman(input.oath)})` : '';
  const daily = input.isDaily && input.dailyDate ? ` · Daily ${input.dailyDate}${input.dailyPractice ? ' (practice)' : ''}` : '';
  const challenge = input.challengeName ? ` · Challenge: ${input.challengeName}` : '';
  const loadout = input.loadoutName ? ` · Deck: ${input.loadoutName}` : '';
  const assisted = input.assisted ? ' · Assisted' : '';
  return `Wildkin — ${outcome} with ${input.starterName}${oath} · ${input.score.toLocaleString('en-US')} pts · Seed ${formatSeed(input.seed)}${daily}${challenge}${loadout}${assisted}\nPlay: ${PLAY_URL}`;
}

/** Run setup fields that Replay needs to rebuild the same climb. */
export interface ReplaySetupInput {
  seed: number;
  oath?: number;
  challengeId?: string | null;
  starterLoadout?: StarterLoadoutId;
  assists?: AssistOptions;
}

/**
 * Build start options for a seeded replay, keeping challenge, opening deck and active assists.
 * Daily runs still replay as a normal seeded climb (no Daily flag).
 */
export function buildReplayOptions(setup: ReplaySetupInput): StartRunOptions {
  const options: StartRunOptions = {
    seed: setup.seed,
    oath: setup.oath ?? 0,
    challengeId: setup.challengeId ?? null,
    loadout: setup.starterLoadout ?? 'classic',
  };
  if (setup.assists && (setup.assists.extraHp || setup.assists.softerEnemies)) {
    options.assists = {
      extraHp: Boolean(setup.assists.extraHp),
      softerEnemies: Boolean(setup.assists.softerEnemies),
    };
  }
  return options;
}
