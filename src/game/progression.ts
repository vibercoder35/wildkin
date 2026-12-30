import { CARDS } from '../data/cards';
import { MONSTERS } from '../data/monsters';
import { RELICS } from '../data/relics';
import { isUnscoredRun } from './assists';
import type { CombatEvent, MetaState, MonsterDef, RunState } from './types';

/** Bond points needed for each bond level (0–3). */
export const BOND_THRESHOLDS = [0, 3, 8, 15] as const;
export const MAX_BOND_LEVEL = BOND_THRESHOLDS.length - 1;
/** Bond level that unlocks the evolved look. */
export const BOND_EVOLVED_LEVEL = 3;
/** Bond level that upgrades signature cards for owned species. */
export const BOND_CARD_LEVEL = 2;
export const BOND_LEVEL_NAMES = ['New bond', 'Trusted', 'Bonded', 'Ascended'] as const;
export const BOND_LEVEL_DESCRIPTIONS = [
  'Meet this wildkin and climb together.',
  'Your wildkin fights beside you with growing trust.',
  'Signature cards are stronger when this species joins your party.',
  'Your wildkin takes its Ascended form.',
] as const;

export interface BondProgress {
  points: number;
  level: number;
  levelName: string;
  /** Points earned inside the current level. */
  current: number;
  /** Points needed to reach the next level (null at max level). */
  next: number | null;
  maxLevel: boolean;
  evolved: boolean;
  improvedCards: boolean;
}

export function clampBondLevel(level: number): number {
  if (!Number.isFinite(level)) return 0;
  return Math.max(0, Math.min(MAX_BOND_LEVEL, Math.floor(level)));
}

/** True for species that can be caught and join your party. Only they earn bond points. */
export function isBondableSpecies(speciesId: string | null | undefined): boolean {
  return Boolean(speciesId && MONSTERS[speciesId]?.recruitable);
}

export function getBondLevel(points: number): number {
  const safe = Number.isFinite(points) && points > 0 ? Math.floor(points) : 0;
  let level = 0;
  for (let i = 0; i < BOND_THRESHOLDS.length; i += 1) {
    if (safe >= BOND_THRESHOLDS[i]) level = i;
  }
  return level;
}

export function getBondProgress(points: number): BondProgress {
  const safe = Number.isFinite(points) && points > 0 ? Math.floor(points) : 0;
  const level = getBondLevel(safe);
  const maxLevel = level >= MAX_BOND_LEVEL;
  const current = safe - BOND_THRESHOLDS[level];
  const next = maxLevel ? null : BOND_THRESHOLDS[level + 1] - BOND_THRESHOLDS[level];
  return {
    points: safe,
    level,
    levelName: BOND_LEVEL_NAMES[level],
    current: maxLevel ? 0 : current,
    next,
    maxLevel,
    evolved: level >= BOND_EVOLVED_LEVEL,
    improvedCards: level >= BOND_CARD_LEVEL,
  };
}

/** Bond level snapshot for every species, for improving signature cards in a run. */
export function getBondLevelsSnapshot(bonds: Record<string, number> | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  for (const id of Object.keys(MONSTERS)) {
    if (!isBondableSpecies(id)) continue;
    const level = getBondLevel(bonds?.[id] ?? 0);
    if (level > 0) out[id] = level;
  }
  return out;
}

/** True when a signature card belongs to a party species with improved-card bond. */
export function isSignatureCardBondUpgraded(run: Pick<RunState, 'bondLevels'>, cardId: string): boolean {
  const def = CARDS[cardId];
  if (!def?.monsterId) return false;
  const level = run.bondLevels?.[def.monsterId] ?? 0;
  return level >= BOND_CARD_LEVEL && (MONSTERS[def.monsterId]?.signatureCards.includes(cardId) ?? false);
}

export function getEvolvedMonsterName(def: Pick<MonsterDef, 'name'>): string {
  return `Ascended ${def.name}`;
}

/** Apply bond gains from combat events to meta. Unknown and non-catchable species are ignored. */
export function applyBondEvents(meta: MetaState, events: CombatEvent[]): MetaState {
  let changed = false;
  let bonds: Record<string, number> | null = null;
  for (const event of events) {
    if (event.type !== 'bond') continue;
    if (!isBondableSpecies(event.speciesId) || event.amount <= 0) continue;
    if (!bonds) bonds = { ...meta.bonds };
    bonds[event.speciesId] = (bonds[event.speciesId] ?? 0) + Math.floor(event.amount);
    changed = true;
  }
  return changed && bonds ? { ...meta, bonds } : meta;
}

/**
 * Merge cards, relics and species seen in a run into the Field Guide codex.
 * Returns the same meta object when nothing new was discovered.
 */
export function mergeCodexDiscoveries(meta: MetaState, run: RunState): MetaState {
  const seenCards = new Set(meta.seenCards);
  const seenRelics = new Set(meta.seenRelics);
  const seenSpecies = new Set(meta.seenSpecies);
  const caughtSpecies = new Set(meta.caughtSpecies);
  const scoredCaughtSpecies = new Set(meta.scoredCaughtSpecies ?? meta.caughtSpecies);
  const tracksScoredCatches = !isUnscoredRun(run);
  let changed = false;

  const addCard = (id: string | null | undefined) => {
    if (id && CARDS[id] && !seenCards.has(id)) {
      seenCards.add(id);
      changed = true;
    }
  };
  const addRelic = (id: string | null | undefined) => {
    if (id && RELICS[id] && !seenRelics.has(id)) {
      seenRelics.add(id);
      changed = true;
    }
  };
  const addSpecies = (id: string | null | undefined) => {
    if (id && MONSTERS[id] && !seenSpecies.has(id)) {
      seenSpecies.add(id);
      changed = true;
    }
  };

  for (const card of run.deck) addCard(card.cardId);
  for (const id of run.seenCards ?? []) addCard(id);
  for (const id of run.relics) addRelic(id);
  for (const id of run.seenRelics ?? []) addRelic(id);
  for (const id of run.seenSpecies) addSpecies(id);
  for (const id of run.caughtSpecies) {
    addSpecies(id);
    if (MONSTERS[id] && !caughtSpecies.has(id)) {
      caughtSpecies.add(id);
      changed = true;
    }
    if (tracksScoredCatches && MONSTERS[id] && !scoredCaughtSpecies.has(id)) {
      scoredCaughtSpecies.add(id);
      changed = true;
    }
  }
  addCard(run.reward?.chosenCardId);
  for (const id of run.reward?.cardChoices ?? []) addCard(id);
  addRelic(run.reward?.relicId);
  for (const id of run.shop?.relicIds ?? []) addRelic(id);
  for (const id of run.shop?.cardIds ?? []) addCard(id);
  for (const stock of Object.values(run.shops)) {
    for (const id of stock.relicIds) addRelic(id);
    for (const id of stock.cardIds) addCard(id);
  }

  if (!changed) return meta;
  return {
    ...meta,
    seenCards: Array.from(seenCards),
    seenRelics: Array.from(seenRelics),
    seenSpecies: Array.from(seenSpecies),
    caughtSpecies: Array.from(caughtSpecies),
    scoredCaughtSpecies: Array.from(scoredCaughtSpecies),
  };
}

/** Every species id that can appear in the Field Guide, in bestiary order. */
export const ALL_SPECIES_IDS: string[] = Object.keys(MONSTERS);
