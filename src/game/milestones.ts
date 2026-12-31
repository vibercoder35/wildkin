import { CHALLENGES } from './challenges';
import { dateKeyToMs } from './records';
import { EARLY_WILD_IDS, LATE_WILD_IDS, STARTER_IDS } from '../data/monsters';
import type { MetaState, RunLogEntry } from './types';

export type MilestoneIcon =
  | 'paw'
  | 'crown'
  | 'sparkles'
  | 'heart'
  | 'flame'
  | 'trophy'
  | 'mountain'
  | 'package'
  | 'layers'
  | 'hash'
  | 'calendar'
  | 'cards';

export interface MilestoneDef {
  id: string;
  name: string;
  /** Profile title granted by this milestone. */
  title: string;
  description: string;
  icon: MilestoneIcon;
}

/** Local milestones. They grant profile titles only, never gameplay power. */
export const MILESTONES: MilestoneDef[] = [
  {
    id: 'first_catch',
    name: 'First Friend',
    title: 'Kindred',
    description: 'Catch a wild wildkin.',
    icon: 'paw',
  },
  {
    id: 'first_win',
    name: 'Crown Breaker',
    title: 'Wardenbane',
    description: 'Defeat a Grove Warden and finish a climb.',
    icon: 'crown',
  },
  {
    id: 'all_starters',
    name: 'Four of a Kind',
    title: 'Beastcaller',
    description: 'Win a climb with each of the four starters.',
    icon: 'sparkles',
  },
  {
    id: 'all_wilds',
    name: 'Kindred Spirits',
    title: 'Wildheart',
    description: 'Catch every wild wildkin.',
    icon: 'heart',
  },
  {
    id: 'oath_iii',
    name: 'Oathkeeper',
    title: 'Oathkeeper',
    description: 'Win a climb at Oath III or higher.',
    icon: 'flame',
  },
  {
    id: 'all_challenges',
    name: 'Trial Master',
    title: 'Trailblazer',
    description: 'Win all four optional challenges.',
    icon: 'trophy',
  },
  {
    id: 'summit_2',
    name: 'Above the Crown',
    title: 'Sky Climber',
    description: 'Clear Summit 2.',
    icon: 'mountain',
  },
  {
    id: 'collector',
    name: 'Treasure Hunter',
    title: 'Collector',
    description: 'Finish a climb holding 5 or more held items.',
    icon: 'package',
  },
  {
    id: 'full_party',
    name: 'Full House',
    title: 'Pack Leader',
    description: 'Finish a climb with 3 wildkin in your party.',
    icon: 'layers',
  },
  {
    id: 'ten_seeds',
    name: 'Pathfinder',
    title: 'Pathfinder',
    description: 'Finish climbs on 10 different seeds.',
    icon: 'hash',
  },
  {
    id: 'daily_three',
    name: 'Daily Habit',
    title: 'Regular',
    description: 'Record 3 scored Daily Spire results.',
    icon: 'calendar',
  },
  {
    id: 'deck_master',
    name: 'Deck Fashioner',
    title: 'Deckwright',
    description: 'Finish a climb with 25 or more cards.',
    icon: 'cards',
  },
];

export const MILESTONE_IDS: string[] = MILESTONES.map((item) => item.id);

const WILD_IDS = [...EARLY_WILD_IDS, ...LATE_WILD_IDS];

export function getMilestoneDef(id: string | null | undefined): MilestoneDef | null {
  if (!id) return null;
  return MILESTONES.find((item) => item.id === id) ?? null;
}

/** True for finished-run log entries that count toward scored milestones. */
export function isScoredHistoryEntry(entry: RunLogEntry): boolean {
  return !entry.dailyPractice && !entry.dailyArchive && !entry.assisted && !entry.gauntlet;
}

function scoredCaught(meta: MetaState): string[] {
  return meta.scoredCaughtSpecies ?? meta.caughtSpecies ?? [];
}

export interface MilestoneProgress {
  current: number;
  target: number;
  /** Short human-readable progress line. */
  detail: string;
}

function scoredHistory(meta: MetaState): RunLogEntry[] {
  return (meta.runHistory ?? []).filter(isScoredHistoryEntry);
}

function entryPartySize(entry: RunLogEntry): number {
  if (typeof entry.partySize === 'number' && Number.isFinite(entry.partySize)) return entry.partySize;
  return Array.isArray(entry.party) ? entry.party.length : 0;
}

function maxOf(values: number[]): number {
  return values.reduce((best, value) => Math.max(best, value), 0);
}

export function getMilestoneProgress(meta: MetaState, milestoneId: string): MilestoneProgress {
  const history = scoredHistory(meta);
  const scoredWins = history.filter((entry) => entry.won);
  switch (milestoneId) {
    case 'first_catch': {
      const caught = scoredCaught(meta).filter((id) => WILD_IDS.includes(id)).length;
      return { current: Math.min(1, caught), target: 1, detail: caught > 0 ? 'A wildkin joined you.' : 'No wild wildkin caught yet.' };
    }
    case 'first_win': {
      const wins = scoredWins.length;
      return { current: Math.min(1, wins), target: 1, detail: wins > 0 ? 'The Warden is beaten.' : 'No scored win yet.' };
    }
    case 'all_starters': {
      const starters = new Set(scoredWins.map((entry) => entry.starterId).filter((id) => STARTER_IDS.includes(id)));
      return { current: starters.size, target: STARTER_IDS.length, detail: `${starters.size} / ${STARTER_IDS.length} starters won` };
    }
    case 'all_wilds': {
      const caught = new Set(scoredCaught(meta).filter((id) => WILD_IDS.includes(id)));
      return { current: caught.size, target: WILD_IDS.length, detail: `${caught.size} / ${WILD_IDS.length} wild wildkin caught` };
    }
    case 'oath_iii': {
      const won = scoredWins.some((entry) => (entry.oath ?? 0) >= 3);
      return { current: won ? 1 : 0, target: 1, detail: won ? 'Beat Oath III or higher.' : 'Win at Oath III or higher.' };
    }
    case 'all_challenges': {
      const ids = new Set(CHALLENGES.map((challenge) => challenge.id));
      const won = new Set(scoredWins.map((entry) => entry.challengeId).filter((id): id is string => Boolean(id && ids.has(id))));
      return { current: won.size, target: ids.size, detail: `${won.size} / ${ids.size} challenges won` };
    }
    case 'summit_2': {
      const won = scoredWins.some((entry) => (entry.summitLeg ?? 0) >= 2);
      return { current: won ? 1 : 0, target: 1, detail: won ? 'Cleared Summit 2.' : 'Clear Summit 2.' };
    }
    case 'collector': {
      const best = maxOf(history.map((entry) => (Array.isArray(entry.relics) ? entry.relics.length : 0)));
      return { current: Math.min(5, best), target: 5, detail: `Most held items in one climb: ${best} / 5` };
    }
    case 'full_party': {
      const best = maxOf(history.map(entryPartySize));
      return { current: Math.min(3, best), target: 3, detail: `Largest party at the finish: ${best} / 3` };
    }
    case 'ten_seeds': {
      const seeds = new Set(history.map((entry) => entry.seed));
      return { current: Math.min(10, seeds.size), target: 10, detail: `${seeds.size} / 10 different seeds finished` };
    }
    case 'daily_three': {
      const days = Object.keys(meta.dailyResults ?? {}).filter((key) => dateKeyToMs(key) !== null).length;
      return { current: Math.min(3, days), target: 3, detail: `${days} / 3 scored Daily results` };
    }
    case 'deck_master': {
      const best = maxOf(history.map((entry) => (typeof entry.deckSize === 'number' ? entry.deckSize : 0)));
      return { current: Math.min(25, best), target: 25, detail: `Largest deck at the finish: ${best} / 25` };
    }
    default:
      return { current: 0, target: 1, detail: '' };
  }
}

/**
 * Unlock any milestones whose goal is now met. Returns the same meta object when
 * nothing changed. The first unlocked title is equipped automatically.
 */
export function evaluateMilestones(
  meta: MetaState,
  now: number = Date.now(),
): { meta: MetaState; newlyUnlocked: string[] } {
  const existing = meta.milestones ?? {};
  const newlyUnlocked: string[] = [];
  const unlockedAt = Number.isFinite(now) ? Math.max(0, Math.floor(now)) : Date.now();
  for (const def of MILESTONES) {
    if (existing[def.id] !== undefined) continue;
    const progress = getMilestoneProgress(meta, def.id);
    if (progress.current >= progress.target) newlyUnlocked.push(def.id);
  }
  if (newlyUnlocked.length === 0) return { meta, newlyUnlocked };
  const milestones: Record<string, number> = { ...existing };
  for (const id of newlyUnlocked) milestones[id] = unlockedAt;
  const equippedMilestone =
    meta.equippedMilestone && existing[meta.equippedMilestone] !== undefined ? meta.equippedMilestone : newlyUnlocked[0];
  return { meta: { ...meta, milestones, equippedMilestone }, newlyUnlocked };
}

/** Active profile title definition, or null when none is chosen. */
export function getEquippedTitle(meta: Pick<MetaState, 'equippedMilestone' | 'milestones'>): MilestoneDef | null {
  const id = meta.equippedMilestone;
  if (!id || meta.milestones?.[id] === undefined) return null;
  return getMilestoneDef(id);
}
