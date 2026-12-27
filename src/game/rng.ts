/**
 * Deterministic pseudo-random helpers.
 *
 * Runs keep a uint32 `rngState` that every run and battle action advances in a
 * fixed order. The same seed plus the same actions always produce the same run.
 */

export interface RngCarrier {
  rngState: number;
}

/** Scramble a seed into a fresh RNG state. */
export function mixSeed(seed: number): number {
  let t = ((seed >>> 0) + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), 1 | t);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return (t ^ (t >>> 14)) >>> 0;
}

/** Next float in [0, 1). Advances the carrier's state. */
export function nextRandom(carrier: RngCarrier): number {
  carrier.rngState = (carrier.rngState + 0x6d2b79f5) | 0;
  let t = carrier.rngState;
  t = Math.imul(t ^ (t >>> 15), 1 | t);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Integer in [0, maxExclusive). */
export function randomInt(carrier: RngCarrier, maxExclusive: number): number {
  return Math.floor(nextRandom(carrier) * maxExclusive);
}

/** Integer in [min, maxInclusive]. */
export function randomRange(carrier: RngCarrier, min: number, maxInclusive: number): number {
  return min + Math.floor(nextRandom(carrier) * (maxInclusive - min + 1));
}

export function randomPick<T>(carrier: RngCarrier, list: T[]): T {
  return list[randomInt(carrier, list.length)];
}

/** Fisher–Yates shuffle. Returns a new array and advances the carrier. */
export function randomShuffle<T>(carrier: RngCarrier, list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = randomInt(carrier, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Pick up to `count` distinct items in random order. */
export function randomUniquePick<T>(carrier: RngCarrier, list: T[], count: number): T[] {
  const pool = [...list];
  const out: T[] = [];
  while (pool.length > 0 && out.length < count) {
    out.push(pool.splice(randomInt(carrier, pool.length), 1)[0]);
  }
  return out;
}

/** Stateless generator (mulberry32) for map layout: `const rng = createRng(seed)`. */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
