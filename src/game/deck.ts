import type { CardDef, CardInstance, CardType, Element } from './types';
import { getCardDef, getCardStats, type CardStats } from './rules';

/** Filter values for the deck review tools. `all` keeps every group. */
export type DeckTypeFilter = 'all' | CardType;
export type DeckElementFilter = 'all' | Element | 'none';
export type DeckUpgradeFilter = 'all' | 'base' | 'upgraded';

export interface DeckFilters {
  type: DeckTypeFilter;
  element: DeckElementFilter;
  upgraded: DeckUpgradeFilter;
}

export const DEFAULT_DECK_FILTERS: DeckFilters = {
  type: 'all',
  element: 'all',
  upgraded: 'all',
};

export const DECK_TYPE_OPTIONS: Array<{ value: DeckTypeFilter; label: string }> = [
  { value: 'all', label: 'All types' },
  { value: 'attack', label: 'Attack' },
  { value: 'skill', label: 'Skill' },
  { value: 'power', label: 'Power' },
  { value: 'capture', label: 'Capture' },
];

export const DECK_UPGRADE_OPTIONS: Array<{ value: DeckUpgradeFilter; label: string }> = [
  { value: 'all', label: 'All upgrades' },
  { value: 'base', label: 'Base only' },
  { value: 'upgraded', label: 'Upgraded only' },
];

/** One stack of identical cards: same card id and same upgrade state. */
export interface DeckGroup {
  /** Stable id for this card id, upgrade state and upgrade path. */
  key: string;
  cardId: string;
  upgraded: boolean;
  /** Chosen branching upgrade path when upgraded ('a' = classic). */
  upgradePath: 'a' | 'b';
  /** Number of copies in the deck. */
  count: number;
  /** Underlying instance uids, in deck order. The first uid is the representative. */
  uids: string[];
  /** First instance in the deck; its uid represents the group for one-copy actions. */
  representative: CardInstance;
  def: CardDef;
  stats: CardStats;
}

/** Key shared by every copy of the same card in the same upgrade state. */
export function deckGroupKey(inst: Pick<CardInstance, 'cardId' | 'upgraded' | 'upgradePath'>): string {
  if (!inst.upgraded) return `${inst.cardId}:base`;
  return inst.upgradePath === 'b' ? `${inst.cardId}:upgraded:b` : `${inst.cardId}:upgraded`;
}

function compareGroups(a: DeckGroup, b: DeckGroup): number {
  if (a.stats.cost !== b.stats.cost) return a.stats.cost - b.stats.cost;
  const byName = a.def.name.localeCompare(b.def.name);
  if (byName !== 0) return byName;
  if (a.upgraded !== b.upgraded) return a.upgraded ? 1 : -1;
  if (a.upgradePath !== b.upgradePath) return a.upgradePath.localeCompare(b.upgradePath);
  return a.cardId.localeCompare(b.cardId);
}

/** Group identical copies (card id + upgraded) and sort by cost, then name. */
export function groupDeck(deck: readonly CardInstance[]): DeckGroup[] {
  const byKey = new Map<string, DeckGroup>();
  for (const inst of deck) {
    const key = deckGroupKey(inst);
    const existing = byKey.get(key);
    if (existing) {
      existing.count += 1;
      existing.uids.push(inst.uid);
      continue;
    }
    const def = getCardDef(inst.cardId);
    const upgradePath = inst.upgradePath ?? 'a';
    byKey.set(key, {
      key,
      cardId: inst.cardId,
      upgraded: inst.upgraded,
      upgradePath,
      count: 1,
      uids: [inst.uid],
      representative: inst,
      def,
      stats: getCardStats(def, inst.upgraded, upgradePath),
    });
  }
  return Array.from(byKey.values()).sort(compareGroups);
}

/** True when a group passes every active filter. */
export function matchesDeckFilters(group: DeckGroup, filters: DeckFilters): boolean {
  if (filters.type !== 'all' && group.def.type !== filters.type) return false;
  if (filters.element !== 'all' && group.def.element !== filters.element) return false;
  if (filters.upgraded === 'base' && group.upgraded) return false;
  if (filters.upgraded === 'upgraded' && !group.upgraded) return false;
  return true;
}

/** Keep only groups that pass the type, element, and upgrade filters. */
export function filterDeckGroups(groups: readonly DeckGroup[], filters: DeckFilters): DeckGroup[] {
  if (!hasActiveDeckFilters(filters)) return [...groups];
  return groups.filter((group) => matchesDeckFilters(group, filters));
}

/** Group the deck and apply filters in one step. */
export function reviewDeck(deck: readonly CardInstance[], filters: DeckFilters = DEFAULT_DECK_FILTERS): DeckGroup[] {
  return filterDeckGroups(groupDeck(deck), filters);
}

export function hasActiveDeckFilters(filters: DeckFilters): boolean {
  return filters.type !== 'all' || filters.element !== 'all' || filters.upgraded !== 'all';
}

/** A fresh default filter object, safe to store in component state. */
export function createDefaultDeckFilters(): DeckFilters {
  return { ...DEFAULT_DECK_FILTERS };
}
