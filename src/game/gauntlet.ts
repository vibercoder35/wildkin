import { BOSS_IDS, MONSTERS } from '../data/monsters';
import { getStarterLoadout } from './loadouts';
import { hashString, PLAY_URL, formatSeed } from './seed';
import type { RunLogEntry, RunState, StarterLoadoutId, StartRunOptions } from './types';

/** Number of Grove Wardens fought in one Warden Gauntlet run. */
export const GAUNTLET_ROUNDS = 3;
/** Share of max HP restored to each living party member between Warden rounds. */
export const GAUNTLET_BETWEEN_HEAL_PERCENT = 0.2;
/** Extra max HP each Warden gains per round after the first (+10% per round). */
export const GAUNTLET_ROUND_HP_STEP = 0.1;
/** Longest elapsed time a gauntlet result can record (protects against clock jumps). */
export const GAUNTLET_MAX_TIME_MS = 24 * 60 * 60 * 1000;
/** Gaps between gauntlet actions longer than this are treated as idle/offline time. */
export const GAUNTLET_IDLE_GAP_MS = 5 * 60 * 1000;

/** Deterministic Warden order for a gauntlet seed. Every Warden appears once. */
export function getGauntletOrder(seed: number): string[] {
  return [...BOSS_IDS].sort((a, b) => {
    const ha = hashString(`gauntlet-order:${seed}:${a}`);
    const hb = hashString(`gauntlet-order:${seed}:${b}`);
    return ha - hb || a.localeCompare(b);
  });
}

/** Two distinct recruitable wild companions picked deterministically from the seed. */
export function getGauntletCompanions(seed: number): string[] {
  const pool = Object.values(MONSTERS)
    .filter((def) => def.role === 'wild' && def.recruitable && def.signatureCards.length > 0)
    .map((def) => def.id);
  return pool
    .sort((a, b) => {
      const ha = hashString(`gauntlet-companion:${seed}:${a}`);
      const hb = hashString(`gauntlet-companion:${seed}:${b}`);
      return ha - hb || a.localeCompare(b);
    })
    .slice(0, 2);
}

/** Max HP multiplier for the Warden in a 1-based gauntlet round. */
export function getGauntletRoundHpMult(round: number): number {
  const safeRound = Number.isFinite(round) ? Math.max(1, Math.min(GAUNTLET_ROUNDS, Math.floor(round))) : 1;
  return 1 + GAUNTLET_ROUND_HP_STEP * (safeRound - 1);
}

/** True when a run is a Warden Gauntlet run rather than a Spire climb. */
export function isGauntletRun(run: Pick<RunState, 'gauntlet'> | null | undefined): boolean {
  return Boolean(run?.gauntlet);
}

/** Current Warden species for a gauntlet run, or null outside gauntlet. */
export function getGauntletWarden(run: Pick<RunState, 'gauntlet' | 'seed'>): string | null {
  const state = run.gauntlet;
  if (!state) return null;
  const order = Array.isArray(state.order) && state.order.length === state.totalRounds ? state.order : getGauntletOrder(run.seed);
  const index = Math.max(0, Math.min(order.length - 1, state.round - 1));
  return order[index] ?? null;
}

/** Wardens defeated so far in a gauntlet run. A cleared run counts all rounds. */
export function getGauntletCleared(run: Pick<RunState, 'gauntlet' | 'phase'>): number {
  const state = run.gauntlet;
  if (!state) return 0;
  const total = Math.max(1, state.totalRounds);
  if (run.phase === 'won') return total;
  return Math.max(0, Math.min(total, Math.floor(state.cleared ?? 0)));
}

/** Elapsed gauntlet time in milliseconds, clamped to a safe range. */
export function getGauntletTimeMs(run: Pick<RunState, 'gauntlet' | 'endedAt'>): number {
  const state = run.gauntlet;
  if (!state || !Number.isFinite(state.startedAt)) return 0;
  // Newer runs track active play time and skip long idle/offline gaps.
  if (typeof state.elapsedMs === 'number' && Number.isFinite(state.elapsedMs) && state.elapsedMs > 0) {
    return Math.min(GAUNTLET_MAX_TIME_MS, Math.floor(state.elapsedMs));
  }
  const end = typeof run.endedAt === 'number' && Number.isFinite(run.endedAt) ? run.endedAt : Date.now();
  const elapsed = Math.floor(end - state.startedAt);
  if (!Number.isFinite(elapsed) || elapsed <= 0) return 0;
  return Math.min(GAUNTLET_MAX_TIME_MS, elapsed);
}

/** Compact time label such as 2:07 or 1:02:07. */
export function formatGauntletTime(ms: number | undefined): string {
  const safe = typeof ms === 'number' && Number.isFinite(ms) ? Math.max(0, Math.floor(ms)) : 0;
  const totalSeconds = Math.floor(safe / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export interface GauntletScoreRow {
  key: 'wardens' | 'clear' | 'upgrades' | 'relics' | 'health' | 'gold';
  label: string;
  detail: string;
  points: number;
}

/** Score breakdown for a gauntlet run. The score is the sum of these rows. */
export function getGauntletScoreBreakdown(run: RunState): GauntletScoreRow[] {
  const cleared = getGauntletCleared(run);
  const won = run.phase === 'won';
  const upgrades = (run.deck ?? []).filter((card) => card.upgraded).length;
  const relics = (run.relics ?? []).length;
  const partyHp = (run.party ?? []).reduce((sum, member) => sum + Math.max(0, Math.floor(member.hp)), 0);
  const gold = Math.max(0, Math.floor(run.gold ?? 0));
  const rows: GauntletScoreRow[] = [
    { key: 'wardens', label: 'Wardens defeated', detail: `${cleared} × 200`, points: cleared * 200 },
  ];
  if (won) rows.push({ key: 'clear', label: 'Gauntlet clear', detail: 'Clear bonus', points: 200 });
  rows.push(
    { key: 'upgrades', label: 'Upgraded cards', detail: `${upgrades} × 15`, points: upgrades * 15 },
    { key: 'relics', label: 'Held items', detail: `${relics} × 10`, points: relics * 10 },
    { key: 'health', label: 'Party health', detail: `${partyHp} HP ÷ 2`, points: Math.floor(partyHp / 2) },
    { key: 'gold', label: 'Gold carried', detail: `${gold} ÷ 2`, points: Math.floor(gold / 2) },
  );
  return rows;
}

/** Deterministic score for a gauntlet run: rounds cleared, upgrades, items, health and gold. */
export function computeGauntletScore(run: RunState): number {
  return getGauntletScoreBreakdown(run).reduce((sum, row) => sum + row.points, 0);
}

/** Start options that recreate the same gauntlet run. */
export function buildGauntletReplayOptions(input: {
  seed: number;
  loadout?: StarterLoadoutId;
  starterLoadout?: StarterLoadoutId;
}): StartRunOptions {
  return {
    gauntlet: true,
    seed: input.seed,
    loadout: input.starterLoadout ?? input.loadout ?? 'classic',
    oath: 0,
    challengeId: null,
    isDaily: false,
    assists: undefined,
  };
}

export interface GauntletShareInput {
  starterId: string;
  seed: number;
  score: number;
  cleared: number;
  total?: number;
  won: boolean;
  timeMs?: number;
  starterLoadout?: StarterLoadoutId;
}

/** Short share text for a finished gauntlet run. */
export function formatGauntletShareText(input: GauntletShareInput): string {
  const total = input.total ?? GAUNTLET_ROUNDS;
  const cleared = Math.max(0, Math.min(total, Math.floor(input.cleared ?? 0)));
  const starterName = MONSTERS[input.starterId]?.name ?? input.starterId;
  const loadoutName =
    input.starterLoadout === 'alternate' ? getStarterLoadout(input.starterId, 'alternate').name : undefined;
  const outcome = input.won ? 'Gauntlet cleared' : `Gauntlet · ${cleared}/${total} Wardens`;
  const deck = loadoutName ? ` · Deck: ${loadoutName}` : '';
  const time =
    typeof input.timeMs === 'number' && Number.isFinite(input.timeMs) && input.timeMs > 0
      ? ` · ${formatGauntletTime(input.timeMs)}`
      : '';
  return `Wildkin — ${outcome} with ${starterName}${deck} · ${Math.max(0, Math.round(input.score)).toLocaleString('en-US')} pts${time} · Seed ${formatSeed(input.seed)}\nPlay: ${PLAY_URL}`;
}

/** Share text for one gauntlet Climb log row. */
export function formatGauntletLogShareText(entry: RunLogEntry): string {
  return formatGauntletShareText({
    starterId: entry.starterId,
    seed: entry.seed,
    score: entry.score,
    cleared: entry.floor,
    total: GAUNTLET_ROUNDS,
    won: entry.won,
    timeMs: entry.gauntletTimeMs,
    starterLoadout: entry.starterLoadout,
  });
}
