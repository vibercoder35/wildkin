import { isBondableSpecies } from './progression';
import type { RunState } from './types';

export type TipId = 'burn' | 'weak' | 'vulnerable' | 'switch' | 'shop' | 'elite_reward' | 'summit_boon' | 'bond_upgrade';

export type TipIcon = 'flame' | 'wind' | 'shield' | 'swap' | 'bag' | 'trophy' | 'crown' | 'sparkles';

export interface GameTip {
  id: TipId;
  icon: TipIcon;
  title: string;
  body: string;
}

/** Short one-time tips shown the first time a rule appears in play. */
export const GAME_TIPS: GameTip[] = [
  {
    id: 'burn',
    icon: 'flame',
    title: 'Burn wears foes down',
    body: 'Burn deals damage equal to its stacks at the end of that wildkin’s turn. It ignores Block, then drops by 1.',
  },
  {
    id: 'weak',
    icon: 'wind',
    title: 'Weak blunts attacks',
    body: 'Weak makes attacks deal 25% less damage. It drops by 1 at the end of the weakened wildkin’s turn.',
  },
  {
    id: 'vulnerable',
    icon: 'shield',
    title: 'Vulnerable opens guards',
    body: 'Vulnerable makes attacks deal 50% more damage. It drops by 1 at the end of the affected wildkin’s turn.',
  },
  {
    id: 'switch',
    icon: 'swap',
    title: 'Swap to fit the fight',
    body: 'Swapping wildkin costs 1 Energy. The new wildkin can act right away. A fainted wildkin switches out for free.',
  },
  {
    id: 'shop',
    icon: 'bag',
    title: 'Shops sell three things',
    body: 'Shops sell held items, cards and one card removal. Stock is fixed for each shop stop. You can leave without buying.',
  },
  {
    id: 'elite_reward',
    icon: 'trophy',
    title: 'Elites pay well',
    body: 'Trainer elites drop extra gold, a held item and rarer card choices. Their held item is kept as soon as you win.',
  },
  {
    id: 'summit_boon',
    icon: 'crown',
    title: 'Pick a Summit boon',
    body: 'You cleared a Summit leg. Pick one of three boons before climbing higher. Each Summit leg is harder than the last.',
  },
  {
    id: 'bond_upgrade',
    icon: 'sparkles',
    title: 'Bond unlocks new strength',
    body: 'Bond grows for wildkin that join your party. At Bond Lv 2, its signature cards start upgraded in future runs. At Bond Lv 3, it gains an Ascended look. See the Field Guide for progress.',
  },
];

export const TIP_IDS: TipId[] = GAME_TIPS.map((tip) => tip.id);

export function getTip(id: TipId | string | null | undefined): GameTip | null {
  if (!id) return null;
  return GAME_TIPS.find((tip) => tip.id === id) ?? null;
}

function hasStatus(status: { burn?: number; weak?: number; vulnerable?: number } | undefined): {
  burn: boolean;
  weak: boolean;
  vulnerable: boolean;
} {
  return {
    burn: (status?.burn ?? 0) > 0,
    weak: (status?.weak ?? 0) > 0,
    vulnerable: (status?.vulnerable ?? 0) > 0,
  };
}

/**
 * Tip ids that fit the current run screen, in priority order. The shell shows
 * the first one that is still unseen and enabled.
 */
export function getContextTipIds(run: RunState | null): TipId[] {
  if (!run) return [];
  const ids: TipId[] = [];
  const hasBondLevelUp = (run.bondLevelUps ?? []).some(
    (entry) => entry.toLevel >= 1 && isBondableSpecies(entry.speciesId),
  );

  if (run.phase === 'shop') {
    ids.push('shop');
  }

  if (run.phase === 'reward') {
    if (run.reward?.relicId) ids.push('elite_reward');
    if (hasBondLevelUp) ids.push('bond_upgrade');
  }

  if (run.phase === 'won' && run.pendingSummitBoon) {
    ids.push('summit_boon');
  }

  if (run.phase === 'battle' && run.battle) {
    const active = run.battle.partyStatus?.[run.battle.activeUid];
    const enemies = run.battle.enemies ?? [];
    const activeStatus = hasStatus(active);
    const enemyHas = (status: 'burn' | 'weak' | 'vulnerable') => enemies.some((enemy) => enemy[status] > 0);
    if (activeStatus.burn || enemyHas('burn')) ids.push('burn');
    if (activeStatus.weak || enemyHas('weak')) ids.push('weak');
    if (activeStatus.vulnerable || enemyHas('vulnerable')) ids.push('vulnerable');
    if (hasBondLevelUp) ids.push('bond_upgrade');
    const canSwitch = run.party.some((member) => member.hp > 0 && member.uid !== run.battle?.activeUid);
    if (run.party.length > 1 && canSwitch) ids.push('switch');
  }

  return ids;
}
