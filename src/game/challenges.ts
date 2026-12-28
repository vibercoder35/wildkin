import { STARTER_IDS } from '../data/monsters';
import { hashString } from './seed';
import type { BattleKind, Element, RunState } from './types';

/**
 * Optional challenge runs. A challenge is chosen when a run starts and is
 * independent of the Warden's Oath. Each challenge grants a score bonus.
 */
export interface ChallengeDef {
  id: string;
  name: string;
  description: string;
  /** Score multiplier applied on top of normal scoring. */
  scoreMultiplier: number;
  bonusLabel: string;
}

export const CHALLENGES: ChallengeDef[] = [
  {
    id: 'random_starter',
    name: 'Wild Card',
    description: 'Your starter is chosen at random from all four starters.',
    scoreMultiplier: 1.2,
    bonusLabel: '+20% score',
  },
  {
    id: 'no_relics',
    name: 'Empty Paws',
    description: 'Held items never appear. You start with no relic and find no relic rewards.',
    scoreMultiplier: 1.25,
    bonusLabel: '+25% score',
  },
  {
    id: 'mono_element',
    name: 'One Note',
    description: 'Your party must share one element. Wildkin of other elements cannot join or be caught.',
    scoreMultiplier: 1.3,
    bonusLabel: '+30% score',
  },
  {
    id: 'strong_elites',
    name: 'Iron Champions',
    description: 'Elite wildkin and the Warden have 35% more HP. Elites start with +2 Strength.',
    scoreMultiplier: 1.35,
    bonusLabel: '+35% score',
  },
];

export const CHALLENGE_IDS: string[] = CHALLENGES.map((c) => c.id);

export function getChallenge(id: string | null | undefined): ChallengeDef | null {
  if (!id) return null;
  return CHALLENGES.find((item) => item.id === id) ?? null;
}

export function clampChallengeId(id: unknown): string | null {
  return typeof id === 'string' && CHALLENGE_IDS.includes(id) ? id : null;
}

/** Seeded random starter for the Wild Card challenge. */
export function pickChallengeStarter(seed: number): string {
  const index = hashString(`challenge-starter:${seed}`) % STARTER_IDS.length;
  return STARTER_IDS[index];
}

export function isChallenge(run: Pick<RunState, 'challengeId'>, id: string): boolean {
  return run.challengeId === id;
}

export function challengeAllowsRelics(run: Pick<RunState, 'challengeId'>): boolean {
  return !isChallenge(run, 'no_relics');
}

export function challengeAllowsSpecies(
  run: Pick<RunState, 'challengeId' | 'starterId'>,
  starterElement: Element,
  speciesId: string,
  speciesElement: Element,
): boolean {
  if (!isChallenge(run, 'mono_element')) return true;
  void starterElement;
  void speciesId;
  return speciesElement === starterElement;
}

export function challengeEliteHpMultiplier(challengeId: string | null | undefined, kind: BattleKind): number {
  return challengeId === 'strong_elites' && (kind === 'elite' || kind === 'boss') ? 1.35 : 1;
}

export function challengeEnemyStartStrength(challengeId: string | null | undefined, kind: BattleKind): number {
  return challengeId === 'strong_elites' && kind === 'elite' ? 2 : 0;
}

export function challengeScoreMultiplier(challengeId: string | null | undefined): number {
  return getChallenge(challengeId)?.scoreMultiplier ?? 1;
}
