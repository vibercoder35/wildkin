import { MONSTERS } from '../data/monsters';
import { BOND_CARD_LEVEL } from './progression';
import type { StarterLoadoutId } from './types';

export interface DeckEntry {
  cardId: string;
  copies: number;
}

export interface StarterLoadout {
  id: StarterLoadoutId;
  name: string;
  description: string;
  deck: DeckEntry[];
  /** Bond level needed to pick this loadout (0 = always unlocked). */
  unlockBondLevel: number;
}

/** Bond level that unlocks the second opening deck for each starter. */
export const LOADOUT_UNLOCK_BOND_LEVEL = BOND_CARD_LEVEL;

const ALTERNATE_LOADOUTS: Record<string, { name: string; description: string; deck: DeckEntry[] }> = {
  emberkit: {
    name: 'Twin Flame',
    description: 'A burn and switch deck with double Blaze Rush and Flicker Step.',
    deck: [
      { cardId: 'ember_pounce', copies: 1 },
      { cardId: 'cinder_guard', copies: 1 },
      { cardId: 'blaze_rush', copies: 2 },
      { cardId: 'flicker_step', copies: 2 },
      { cardId: 'tag_out', copies: 1 },
      { cardId: 'capture_orb', copies: 2 },
    ],
  },
  tidepaw: {
    name: 'River Dance',
    description: 'A control deck with double Undertow and Refresh Tide.',
    deck: [
      { cardId: 'ripple_jab', copies: 1 },
      { cardId: 'shell_guard', copies: 2 },
      { cardId: 'undertow', copies: 2 },
      { cardId: 'refresh_tide', copies: 2 },
      { cardId: 'capture_orb', copies: 2 },
    ],
  },
  mossling: {
    name: 'Thorn Guard',
    description: 'A debuff deck with double Spore Burst and Deep Roots.',
    deck: [
      { cardId: 'vine_tap', copies: 1 },
      { cardId: 'barkskin', copies: 1 },
      { cardId: 'spore_burst', copies: 2 },
      { cardId: 'deep_roots', copies: 2 },
      { cardId: 'tag_out', copies: 1 },
      { cardId: 'capture_orb', copies: 2 },
    ],
  },
  voltfin: {
    name: 'Storm Relay',
    description: 'A chain deck with double Chain Zap and Relay Dash.',
    deck: [
      { cardId: 'static_nip', copies: 1 },
      { cardId: 'fin_guard', copies: 1 },
      { cardId: 'chain_zap', copies: 2 },
      { cardId: 'relay_dash', copies: 2 },
      { cardId: 'tag_out', copies: 1 },
      { cardId: 'capture_orb', copies: 2 },
    ],
  },
};

function copyDeck(deck: readonly DeckEntry[]): DeckEntry[] {
  return deck.map((entry) => ({ ...entry }));
}

/** Every opening deck for a starter: classic first, then the bond-unlocked alternate. */
export function getStarterLoadouts(starterId: string): StarterLoadout[] {
  const def = MONSTERS[starterId];
  if (!def) return [];
  const classic: StarterLoadout = {
    id: 'classic',
    name: 'Classic',
    description: 'The original opening deck for this starter.',
    deck: copyDeck(def.starterDeck ?? []),
    unlockBondLevel: 0,
  };
  const alt = ALTERNATE_LOADOUTS[starterId];
  if (!alt) return [classic];
  return [
    classic,
    {
      id: 'alternate',
      name: alt.name,
      description: alt.description,
      deck: copyDeck(alt.deck),
      unlockBondLevel: LOADOUT_UNLOCK_BOND_LEVEL,
    },
  ];
}

export function getStarterLoadout(starterId: string, loadoutId: string | null | undefined): StarterLoadout {
  const loadouts = getStarterLoadouts(starterId);
  const found = loadouts.find((item) => item.id === loadoutId);
  return found ?? loadouts[0] ?? { id: 'classic', name: 'Classic', description: '', deck: [], unlockBondLevel: 0 };
}

export function isLoadoutUnlocked(loadoutId: StarterLoadoutId | string | null | undefined, bondLevel: number): boolean {
  if (loadoutId === 'alternate') return bondLevel >= LOADOUT_UNLOCK_BOND_LEVEL;
  return loadoutId === 'classic';
}

/** Deck entries for a loadout. Unknown or locked alternates fall back to the classic deck. */
export function getLoadoutDeck(starterId: string, loadoutId: string | null | undefined): DeckEntry[] {
  return copyDeck(getStarterLoadout(starterId, loadoutId).deck);
}

/**
 * Pick the loadout a new run should use. Daily runs and the Wild Card challenge
 * always use the classic deck so fixed setups stay fair. A locked alternate
 * falls back to classic.
 */
export function resolveStarterLoadout(input: {
  starterId: string;
  requested?: StarterLoadoutId | string | null;
  bondLevel?: number;
  forcedClassic?: boolean;
}): StarterLoadoutId {
  const { starterId, requested, bondLevel = 0, forcedClassic = false } = input;
  if (forcedClassic || requested !== 'alternate') return 'classic';
  if (!ALTERNATE_LOADOUTS[starterId]) return 'classic';
  return isLoadoutUnlocked('alternate', bondLevel) ? 'alternate' : 'classic';
}
