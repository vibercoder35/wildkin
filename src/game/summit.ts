import { hashString } from './seed';
import type { EnemyMove, MonsterDef, RunState } from './types';

/** Alternate move patterns for elites and the Warden, used on Summit legs. */
export const SUMMIT_ALT_PATTERNS: Record<string, string[]> = {
  magmaw: ['magmaw_spit', 'magmaw_eruption', 'magmaw_slam', 'magmaw_hide'],
  tidalon: ['tidalon_roar', 'tidalon_maelstrom', 'tidalon_surf', 'tidalon_aegis'],
  bramblehorn: ['bramblehorn_volley', 'bramblehorn_snare', 'bramblehorn_charge', 'bramblehorn_guard'],
  stormtalon: ['stormtalon_cry', 'stormtalon_flurry', 'stormtalon_stoop', 'stormtalon_wings'],
  gloomstag: ['gloomstag_bloom', 'gloomstag_crash', 'gloomstag_sweep', 'gloomstag_bark'],
  cairnox: ['cairnox_rockslide', 'cairnox_quake', 'cairnox_slam', 'cairnox_wall'],
  winterwing: ['winterwing_screech', 'winterwing_gale', 'winterwing_dive', 'winterwing_rime'],
  terravore: ['terravore_quake', 'terravore_slam', 'terravore_bind', 'terravore_hide'],
  rimefang: ['rimefang_howl', 'rimefang_fangs', 'rimefang_pounce', 'rimefang_veil'],
};

/** Seed-based move-set variant: 1 uses the alternate Summit pattern, 0 uses the base pattern. */
export function getEnemyVariant(run: Pick<RunState, 'seed' | 'summitLeg'>, speciesId: string, kind: string): number {
  if ((kind === 'elite' || kind === 'boss') && run.summitLeg > 0 && SUMMIT_ALT_PATTERNS[speciesId]) {
    return hashString(`summit-variant:${run.seed}:${run.summitLeg}:${speciesId}`) % 2 === 0 ? 1 : 0;
  }
  return 0;
}

/** Move pattern for an enemy, respecting its variant. */
export function getEnemyPattern(def: MonsterDef, variant: number | undefined): string[] {
  if (variant === 1) {
    const alt = SUMMIT_ALT_PATTERNS[def.id];
    if (alt && alt.length > 0) {
      return alt.filter((id) => def.moves.some((move) => move.id === id));
    }
  }
  return def.movePattern.length > 0 ? def.movePattern : def.moves.map((move) => move.id);
}

/** Find a move by id in a monster's move list. */
export function findEnemyMove(def: MonsterDef, moveId: string): EnemyMove {
  return def.moves.find((move) => move.id === moveId) ?? def.moves[0];
}

export type SummitBoonEffect =
  | { type: 'healPartyFlat'; amount: number }
  | { type: 'maxHpGain'; amount: number; heal: number }
  | { type: 'gold'; amount: number }
  | { type: 'upgradeRandomCards'; count: number }
  | { type: 'randomRelic' };

export interface SummitBoonDef {
  id: string;
  name: string;
  description: string;
  effect: SummitBoonEffect;
}

export const SUMMIT_BOONS: SummitBoonDef[] = [
  {
    id: 'campfire_rest',
    name: 'Campfire Rest',
    description: 'Heal every party member by 14 HP.',
    effect: { type: 'healPartyFlat', amount: 14 },
  },
  {
    id: 'wild_hearts',
    name: 'Wild Hearts',
    description: 'Every party member gains +6 max HP and heals 6 HP.',
    effect: { type: 'maxHpGain', amount: 6, heal: 6 },
  },
  {
    id: 'trail_purse',
    name: 'Trail Purse',
    description: 'Gain 40 gold.',
    effect: { type: 'gold', amount: 40 },
  },
  {
    id: 'sharpening_stone',
    name: 'Sharpening Stone',
    description: 'Upgrade 2 random un-upgraded cards in your deck.',
    effect: { type: 'upgradeRandomCards', count: 2 },
  },
  {
    id: 'lost_keepsake',
    name: 'Lost Keepsake',
    description: 'Gain a random held item you do not already own.',
    effect: { type: 'randomRelic' },
  },
];

export function getSummitBoon(id: string): SummitBoonDef | null {
  return SUMMIT_BOONS.find((boon) => boon.id === id) ?? null;
}

/** Deterministic pick of distinct boons using a salt prefix. */
function pickSummitBoons(prefix: string, run: Pick<RunState, 'seed' | 'summitLeg'>, count: number): SummitBoonDef[] {
  const pool = [...SUMMIT_BOONS];
  const out: SummitBoonDef[] = [];
  let salt = 0;
  while (pool.length > 0 && out.length < count) {
    const index = hashString(`${prefix}:${run.seed}:${run.summitLeg}:${salt}`) % pool.length;
    out.push(pool.splice(index, 1)[0]);
    salt += 1;
  }
  return out;
}

/** Deterministic pick of three distinct boons offered after a Summit leg. */
export function getSummitBoonChoices(run: Pick<RunState, 'seed' | 'summitLeg'>, count = 3): SummitBoonDef[] {
  return pickSummitBoons('summit-boon', run, count);
}

/** Deterministic pick of three boons offered at a Summit-only Warden's Cache stop. */
export function getSummitCacheBoonChoices(run: Pick<RunState, 'seed' | 'summitLeg'>, count = 3): SummitBoonDef[] {
  return pickSummitBoons('summit-cache-boon', run, count);
}

/** Human-readable label for a saved Summit boon id. */
export function getSummitBoonName(id: string): string {
  return getSummitBoon(id)?.name ?? id;
}
