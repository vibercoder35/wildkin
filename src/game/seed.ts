import { oathRoman } from './oath';

/**
 * Seed codes are base-36 numbers (1–7 letters or digits), shown in uppercase.
 * Example: seed 123456789 shows as "21I3V9".
 */
export const DAILY_SEED_PREFIX = 'wildkin-daily:';

export function formatSeed(seed: number): string {
  return (seed >>> 0).toString(36).toUpperCase();
}

/** Parse a seed code. Returns null when the text is not a valid 1–7 character base-36 code. */
export function parseSeed(raw: string): number | null {
  const cleaned = raw.trim().replace(/^#/, '').toUpperCase();
  if (!/^[0-9A-Z]{1,7}$/.test(cleaned)) return null;
  const value = parseInt(cleaned, 36);
  if (!Number.isFinite(value) || value < 0 || value > 0xffffffff) return null;
  return value >>> 0;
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

/** Fresh random seed. Uses crypto when available. */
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
}

/** One-line result text for sharing. */
export function formatShareText(input: ShareResultInput): string {
  const outcome = input.won ? 'WIN' : `Floor ${input.floor}`;
  const oath = input.oath && input.oath > 0 ? ` (Oath ${oathRoman(input.oath)})` : '';
  const daily = input.isDaily && input.dailyDate ? ` · Daily ${input.dailyDate}` : '';
  return `Wildkin — ${outcome} with ${input.starterName}${oath} · ${input.score.toLocaleString('en-US')} pts · Seed ${formatSeed(input.seed)}${daily}`;
}
