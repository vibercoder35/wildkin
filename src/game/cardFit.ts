import { ELEMENT_INFO, getCardDef, getCardStats, getMonsterDef } from './rules';
import type { CardInstance, CardType, Element, MonsterInstance, RunState } from './types';

/** Maximum short tags shown on a card helper strip. */
export const MAX_CARD_TAGS = 4;

export type CardFitKind = 'species' | 'element' | 'neutral';

export interface CardFitNote {
  kind: CardFitKind;
  /** Short pill label, e.g. "Fits Emberkit", "Fits Fire" or "Neutral". */
  label: string;
  /** One sentence that explains why the card fits the current party. */
  detail: string;
}

export interface UpgradePreviewSummary {
  name: string;
  cost: number;
  text: string;
  /** Upgraded cost minus base cost. Negative means cheaper. */
  costChange: number;
}

export interface CardHelperInfo {
  owned: number;
  isNew: boolean;
  /** "New" or "Owned ×N". */
  ownedLabel: string;
  tags: string[];
  fit: CardFitNote;
}

const TYPE_FALLBACK_TAG: Record<CardType, string> = {
  attack: 'Attack',
  skill: 'Skill',
  power: 'Power',
  capture: 'Capture',
};

const STATUS_TAG: Record<'burn' | 'weak' | 'vulnerable', string> = {
  burn: 'Burn',
  weak: 'Weak',
  vulnerable: 'Vulnerable',
};

const STATUS_ORDER: Array<'burn' | 'weak' | 'vulnerable'> = ['burn', 'weak', 'vulnerable'];

/** Number of copies of `cardId` in the run deck, upgraded or not. */
export function getOwnedCopyCount(deck: readonly Pick<CardInstance, 'cardId'>[], cardId: string): number {
  let count = 0;
  for (const card of deck) {
    if (card.cardId === cardId) count += 1;
  }
  return count;
}

/**
 * Short role and synergy tags derived from a card's effects, capped to a few
 * key tags. Uses the upgraded effects when `upgraded` is true.
 */
export function getCardTags(cardId: string, upgraded = false): string[] {
  const def = getCardDef(cardId);
  const { effects } = getCardStats(def, upgraded, 'a');
  const tags: string[] = [];
  const add = (tag: string) => {
    if (!tags.includes(tag) && tags.length < MAX_CARD_TAGS) tags.push(tag);
  };

  if (effects.capture) add('Capture');
  if (effects.switchNext) add('Switch');
  if (effects.allEnemies) add('All enemies');
  if ((effects.hits ?? 1) > 1) add('Multi-hit');

  const statuses = new Set<'burn' | 'weak' | 'vulnerable'>();
  for (const status of STATUS_ORDER) {
    if (
      (effects.applyEnemy?.[status] ?? 0) > 0 ||
      (effects.applySelf?.[status] ?? 0) > 0 ||
      effects.bonusVsStatus?.status === status ||
      effects.triggerVsStatus?.status === status ||
      effects.detonateStatus?.status === status ||
      effects.doubleStatus === status
    ) {
      statuses.add(status);
    }
  }
  for (const status of STATUS_ORDER) {
    if (statuses.has(status)) add(STATUS_TAG[status]);
  }

  if ((effects.applySelf?.strength ?? 0) > 0) add('Strength');
  if ((effects.block ?? 0) > 0 || (effects.triggerVsStatus?.block ?? 0) > 0 || (effects.switchBonus?.block ?? 0) > 0) {
    add('Block');
  }
  if ((effects.draw ?? 0) > 0 || (effects.triggerVsStatus?.draw ?? 0) > 0 || (effects.switchBonus?.draw ?? 0) > 0) {
    add('Draw');
  }
  if ((effects.energy ?? 0) > 0 || (effects.triggerVsStatus?.energy ?? 0) > 0 || (effects.switchBonus?.energy ?? 0) > 0) {
    add('Energy');
  }
  if ((effects.heal ?? 0) > 0) add('Heal');

  if (tags.length === 0) tags.push(TYPE_FALLBACK_TAG[def.type]);
  return tags.slice(0, MAX_CARD_TAGS);
}

function elementLabel(element: Element): string {
  return ELEMENT_INFO[element].label;
}

function hasSpecies(members: readonly MonsterInstance[], speciesId: string): boolean {
  return members.some((member) => member.speciesId === speciesId);
}

function hasElement(members: readonly MonsterInstance[], element: Element): boolean {
  return members.some((member) => {
    try {
      return getMonsterDef(member.speciesId).element === element;
    } catch {
      return false;
    }
  });
}

/**
 * Explain how a card fits the current party. Party/reward weighting favors
 * cards of a party species (3×) and cards of a party element (2×).
 */
export function getCardFitNote(run: Pick<RunState, 'party' | 'reserve'>, cardId: string): CardFitNote {
  const def = getCardDef(cardId);
  const party = run.party ?? [];
  const reserve = run.reserve ?? [];

  if (def.monsterId) {
    const inParty = hasSpecies(party, def.monsterId);
    const onBench = !inParty && hasSpecies(reserve, def.monsterId);
    if (inParty || onBench) {
      const name = getMonsterDef(def.monsterId).name;
      return {
        kind: 'species',
        label: `Fits ${name}`,
        detail: inParty ? `Matches ${name} in your party.` : `Matches ${name} on your bench.`,
      };
    }
  }

  if (def.element !== 'none') {
    const label = elementLabel(def.element);
    if (hasElement(party, def.element)) {
      return {
        kind: 'element',
        label: `Fits ${label}`,
        detail: `Matches your ${label} party wildkin.`,
      };
    }
    if (hasElement(reserve, def.element)) {
      return {
        kind: 'element',
        label: `Fits ${label}`,
        detail: `Matches your ${label} wildkin on the bench.`,
      };
    }
  }

  return {
    kind: 'neutral',
    label: 'Neutral',
    detail: def.element === 'none' ? 'Neutral card. Fits any party.' : 'No party match. Still fits any deck.',
  };
}

/** Classic (path A) upgrade preview summary for a card. */
export function getUpgradePreview(cardId: string): UpgradePreviewSummary {
  const def = getCardDef(cardId);
  const base = getCardStats(def, false, 'a');
  const upgraded = getCardStats(def, true, 'a');
  return {
    name: upgraded.name,
    cost: upgraded.cost,
    text: upgraded.text,
    costChange: upgraded.cost - base.cost,
  };
}

/** All helper data shown on a reward or shop card. */
export function getCardHelperInfo(
  run: Pick<RunState, 'deck' | 'party' | 'reserve'>,
  cardId: string,
  showUpgrades = false,
): CardHelperInfo {
  const owned = getOwnedCopyCount(run.deck, cardId);
  return {
    owned,
    isNew: owned === 0,
    ownedLabel: owned === 0 ? 'New' : `Owned ×${owned}`,
    tags: getCardTags(cardId, showUpgrades),
    fit: getCardFitNote(run, cardId),
  };
}
