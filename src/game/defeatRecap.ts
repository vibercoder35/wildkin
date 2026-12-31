import { MONSTERS } from '../data/monsters';
import { getResultFloor } from './run';
import { buildFinalTurns } from './runRecap';
import type { BattleLogEntry, RunRecapTurn, RunState } from './types';

/**
 * Short recap shown on the result screen after a lost climb.
 * Explains who stopped the party, on which floor, and what the fight cost.
 */
export interface DefeatRecap {
  /** Total floor reached when the climb ended (Summit floors count past 13). */
  floor: number;
  /** Name of the enemy that ended the climb. */
  enemyName: string;
  /** Turn count of the final battle when that battle is still saved. */
  fatalTurn?: number;
  /** HP lost from enemy attacks, Burn and self costs this climb. */
  damageTaken: number;
  /** Largest single hit taken this climb, when one was recorded. */
  biggestHit?: { amount: number; source: string };
  /** Last few turns of the final battle, oldest first. Empty when no log was saved. */
  timeline: RunRecapTurn[];
  /** Ready-to-show sentences in display order. */
  lines: string[];
}

/** Last few turns of the final battle from a saved battle log, oldest first. */
export function buildDefeatTimeline(
  log: readonly BattleLogEntry[] | undefined,
  maxTurns = 3,
): RunRecapTurn[] {
  return buildFinalTurns(log, maxTurns);
}

function formatCount(value: number): string {
  return value.toLocaleString('en-US');
}

function enemyNameFor(run: RunState): string {
  const reason = typeof run.defeatReason === 'string' ? run.defeatReason.trim() : '';
  if (reason.length > 0) return reason;
  const battle = run.battle;
  if (!battle) return 'The Spire';
  const enemies = Array.isArray(battle.enemies) ? battle.enemies : [];
  const targetIndex = Number.isFinite(battle.targetIndex) ? battle.targetIndex : 0;
  const picked = enemies[targetIndex] ?? enemies.find((enemy) => enemy.hp > 0) ?? enemies[0];
  if (picked) {
    const def = MONSTERS[picked.speciesId];
    if (def) return def.name;
  }
  return 'The Spire';
}

/**
 * Build a short recap for a lost climb. Returns null for any other phase or
 * when no finish information exists yet.
 */
export function buildDefeatRecap(run: RunState): DefeatRecap | null {
  if (run.phase !== 'lost') return null;
  const floor = getResultFloor(run);
  const enemyName = enemyNameFor(run);
  const battle = run.battle;
  const rawTurn = battle && Number.isFinite(battle.turn) ? Math.floor(battle.turn) : 0;
  const fatalTurn = rawTurn > 0 ? rawTurn : undefined;
  const stats = run.stats;
  // Old saves have stats without damageTaken: leave the damage line out instead
  // of showing a false 0 or a partial total. Damaged numbers still show 0.
  const hasDamageTaken = stats !== undefined && stats.damageTaken !== undefined;
  const damageTaken =
    hasDamageTaken && Number.isFinite(stats.damageTaken) ? Math.max(0, Math.floor(stats.damageTaken as number)) : 0;
  const rawBiggest = stats?.biggestHitTaken;
  const biggestHit =
    rawBiggest && Number.isFinite(rawBiggest.amount) && rawBiggest.amount > 0 && rawBiggest.source
      ? { amount: Math.floor(rawBiggest.amount), source: rawBiggest.source }
      : undefined;

  const lines: string[] = [`Defeated by ${enemyName} on floor ${floor}.`];
  if (fatalTurn !== undefined) {
    lines.push(`The final battle lasted ${fatalTurn} turn${fatalTurn === 1 ? '' : 's'}.`);
  }
  if (hasDamageTaken) {
    lines.push(`Took ${formatCount(damageTaken)} HP of damage this climb.`);
  }
  if (biggestHit) {
    lines.push(`Biggest hit taken: ${formatCount(biggestHit.amount)} from ${biggestHit.source}.`);
  }
  return {
    floor,
    enemyName,
    ...(fatalTurn !== undefined ? { fatalTurn } : {}),
    damageTaken,
    ...(biggestHit ? { biggestHit } : {}),
    timeline: buildDefeatTimeline(battle?.log),
    lines,
  };
}
