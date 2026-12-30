import { EVENTS } from '../data/events';
import { BOSS_IDS, EARLY_WILD_IDS, ELITE_IDS, LATE_WILD_IDS, MONSTERS, STARTER_IDS } from '../data/monsters';
import { getFoeTrait, type FoeTraitDef } from './foeTraits';
import {
  BOND_CARD_LEVEL,
  BOND_EVOLVED_LEVEL,
  BOND_THRESHOLDS,
  getBondProgress,
  isBondableSpecies,
  type BondProgress,
} from './progression';
import { STRONG_AGAINST, getWeaknesses } from './rules';
import { SUMMIT_ALT_PATTERNS } from './summit';
import type { Element, EnemyMove, MonsterDef } from './types';

/* --------------------------- Where to find ------------------------- */

const WILD_STOP_FLOORS: Record<string, string> = {
  early: 'Wild stops on floors 1–5 can offer this wildkin.',
  late: 'Wild stops on floors 6–11 can offer this wildkin.',
};

/** Floor window of a species' own Wildkin encounter event, if it has one. */
export function getSpeciesEncounterFloors(speciesId: string): { minFloor: number; maxFloor: number } | null {
  const event = EVENTS.find((item) => item.speciesId === speciesId);
  if (!event || event.minFloor === undefined || event.maxFloor === undefined) return null;
  return { minFloor: event.minFloor, maxFloor: event.maxFloor };
}

/**
 * Short, accurate lines that tell the player where to meet a species.
 * Works for unknown species too: nothing here reveals a hidden name.
 */
export function getWhereToFind(speciesId: string): string[] {
  const def = MONSTERS[speciesId];
  if (!def) return [];
  const lines: string[] = [];

  if (def.role === 'starter') {
    lines.push('Pick this wildkin as your starter on the title screen before a new climb.');
    if (def.id === 'voltfin') {
      lines.push('Voltfin unlocks after your first Warden win in a scored climb.');
    }
    return lines;
  }

  if (def.role === 'wild') {
    if (EARLY_WILD_IDS.includes(def.id)) lines.push(WILD_STOP_FLOORS.early);
    else if (LATE_WILD_IDS.includes(def.id)) lines.push(WILD_STOP_FLOORS.late);
    const floors = getSpeciesEncounterFloors(def.id);
    if (floors) {
      lines.push(
        `Wildkin encounter on floors ${floors.minFloor}–${floors.maxFloor}, offered only while this species is in your party or reserve.`,
      );
    }
    lines.push('A Wildkin Nest landmark can also offer it to catch.');
    return lines;
  }

  if (def.role === 'elite') {
    lines.push('Trainer elite stops appear on floors 2–11. Each map has three elite rows.');
    lines.push(`Each elite stop picks one of the ${ELITE_IDS.length} trainer elites at random.`);
    lines.push('Elite stops also guard Summit legs.');
    return lines;
  }

  if (def.role === 'boss') {
    lines.push(`Waits at the crown on floor 13, at the end of the climb.`);
    lines.push(`The seed picks which of the ${BOSS_IDS.length} Grove Wardens waits there.`);
    lines.push('Summit legs end at a crown too, with a Grove Warden picked by that leg’s seed.');
    return lines;
  }

  return lines;
}

/* ---------------------------- Battle notes ------------------------- */

export interface BattleNoteMove {
  id: string;
  name: string;
  /** Base numbers only, e.g. "Attack 8 × 2 + Inflict 1 Vulnerable". */
  summary: string;
  description: string;
}

export interface BattleNotesInfo {
  trait: FoeTraitDef;
  /** Elements whose attacks are super effective against this species (1.5×). */
  weakTo: Element[];
  /** Elements this species is super effective against (1.5×). */
  strongAgainst: Element[];
  /** Base move pattern in order, then any other listed moves. */
  moves: BattleNoteMove[];
  /** Warden-only 50% HP rule, or null for elites. */
  enrageLine: string | null;
  /** Summit note when the species has an alternate Summit pattern. */
  summitNote: string | null;
}

/**
 * Base numbers for one enemy move before floor, Oath and Summit scaling.
 * Mirrors the order used by the enemy intent text.
 */
export function getMoveSummary(move: EnemyMove): string {
  const parts: string[] = [];
  const hits = Math.max(1, move.hits ?? 1);
  if (move.damage && move.damage > 0) {
    parts.push(hits > 1 ? `Attack ${move.damage} × ${hits}` : `Attack ${move.damage}`);
  }
  if (move.block && move.block > 0) parts.push(`Gain ${move.block} Block`);
  if (move.heal && move.heal > 0) parts.push(`Heal ${move.heal} HP`);
  if (move.strength && move.strength > 0) parts.push(`Gain ${move.strength} Strength`);
  if (move.applyPlayer?.burn) parts.push(`Inflict ${move.applyPlayer.burn} Burn`);
  if (move.applyPlayer?.weak) parts.push(`Inflict ${move.applyPlayer.weak} Weak`);
  if (move.applyPlayer?.vulnerable) parts.push(`Inflict ${move.applyPlayer.vulnerable} Vulnerable`);
  return parts.length > 0 ? parts.join(' + ') : 'No attack or effect';
}

/** True for the non-catchable species that have battle notes (trainer elites and Wardens). */
export function hasBattleNotes(speciesId: string): boolean {
  const def = MONSTERS[speciesId];
  if (!def || (def.role !== 'elite' && def.role !== 'boss')) return false;
  return Boolean(getFoeTrait(speciesId));
}

/**
 * Habit, matchups, base moves and Warden rules for an elite or Warden.
 * Returns null for starters and wild wildkin.
 */
export function getBattleNotes(speciesId: string): BattleNotesInfo | null {
  const def = MONSTERS[speciesId];
  if (!def || (def.role !== 'elite' && def.role !== 'boss')) return null;
  const trait = getFoeTrait(speciesId);
  if (!trait) return null;

  const ordered: EnemyMove[] = [];
  const seen = new Set<string>();
  for (const moveId of def.movePattern) {
    const move = def.moves.find((item) => item.id === moveId);
    if (move && !seen.has(move.id)) {
      ordered.push(move);
      seen.add(move.id);
    }
  }
  for (const move of def.moves) {
    if (!seen.has(move.id)) {
      ordered.push(move);
      seen.add(move.id);
    }
  }

  return {
    trait,
    weakTo: getWeaknesses(def.element),
    strongAgainst: [...STRONG_AGAINST[def.element]],
    moves: ordered.map((move) => ({
      id: move.id,
      name: move.name,
      summary: getMoveSummary(move),
      description: move.description ?? '',
    })),
    enrageLine:
      def.role === 'boss'
        ? 'At 50% HP or less: enrages once and gains +2 Strength. At Oath IX+ it enrages at 65% HP.'
        : null,
    summitNote: SUMMIT_ALT_PATTERNS[speciesId] ? 'In the Summit, it may use a different move set.' : null,
  };
}

/* ----------------------------- Bonds ------------------------------- */

export type BondGroup = 'starter' | 'wild';

export interface BondRoadmapRow {
  speciesId: string;
  group: BondGroup;
  species: MonsterDef;
  progress: BondProgress;
  /** What the player gets next and how many points it needs. */
  nextUnlock: string;
}

export interface BondRoadmap {
  starters: BondRoadmapRow[];
  wilds: BondRoadmapRow[];
  /** All 16 catchable species: starters first, then early wilds, then late wilds. */
  rows: BondRoadmapRow[];
  total: number;
  /** Species at Bond Lv 2 (Bonded) or higher. */
  bondedCount: number;
  /** Species at Bond Lv 3 (Ascended). */
  ascendedCount: number;
}

/** Next-unlock line for one species, using its saved total bond points. */
export function getBondUnlockText(speciesId: string, progress: BondProgress): string {
  const def = MONSTERS[speciesId];
  if (!def || !isBondableSpecies(speciesId)) return '';
  if (progress.maxLevel) return 'Max bond · Ascended look unlocked.';
  if (progress.level < BOND_CARD_LEVEL) {
    const left = Math.max(0, BOND_THRESHOLDS[BOND_CARD_LEVEL] - progress.points);
    const starterPerk = def.role === 'starter' ? ' and the alternate deck unlocks' : '';
    return `${left} ${left === 1 ? 'pt' : 'pts'} to Bonded (Lv ${BOND_CARD_LEVEL}): signature cards start upgraded${starterPerk}.`;
  }
  const left = Math.max(0, BOND_THRESHOLDS[BOND_EVOLVED_LEVEL] - progress.points);
  return `${left} ${left === 1 ? 'pt' : 'pts'} to Ascended (Lv ${BOND_EVOLVED_LEVEL}): evolved look.`;
}

/** One list of all catchable species with bond level and points to the next unlock. */
export function getBondRoadmap(bonds: Record<string, number> | undefined): BondRoadmap {
  const rows: BondRoadmapRow[] = [];
  const allIds = [...STARTER_IDS, ...EARLY_WILD_IDS, ...LATE_WILD_IDS].filter((id) => MONSTERS[id] && isBondableSpecies(id));
  for (const id of allIds) {
    const species = MONSTERS[id];
    const progress = getBondProgress(bonds?.[id] ?? 0);
    rows.push({
      speciesId: id,
      group: species.role === 'starter' ? 'starter' : 'wild',
      species,
      progress,
      nextUnlock: getBondUnlockText(id, progress),
    });
  }
  const starters = rows.filter((row) => row.group === 'starter');
  const wilds = rows.filter((row) => row.group === 'wild');
  return {
    starters,
    wilds,
    rows,
    total: rows.length,
    bondedCount: rows.filter((row) => row.progress.level >= BOND_CARD_LEVEL).length,
    ascendedCount: rows.filter((row) => row.progress.level >= BOND_EVOLVED_LEVEL).length,
  };
}
