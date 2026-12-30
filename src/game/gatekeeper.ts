import { ELITE_IDS, MONSTERS, TRAINER_NAMES } from '../data/monsters';
import { hashString } from './seed';

/** Row index (0-based) of the fixed floor-7 gatekeeper stop. */
export const GATEKEEPER_ROW = 6;
/** Floor number shown to the player (1-based) for the gatekeeper stop. */
export const GATEKEEPER_FLOOR = GATEKEEPER_ROW + 1;
/**
 * Gatekeeper battle scaling offset. The floor-7 gatekeeper is mandatory for
 * every path, so it uses elite stats from this many rows lower. That keeps it
 * a little softer than a full elite at its floor (tuned with the simulator).
 */
export const GATEKEEPER_SCALE_ROW_OFFSET = 3;

/** Reward summary shared by map hints and previews. */
export const GATEKEEPER_REWARDS =
  'Rewards: extra gold, a rarer card choice and a choice of three held items — pick one or leave it.';

/** Deterministic gatekeeper elite species for a run seed. */
export function getGatekeeperSpecies(seed: number): string {
  const index = hashString(`gatekeeper:${seed}`) % ELITE_IDS.length;
  return ELITE_IDS[index] ?? ELITE_IDS[0];
}

/** Deterministic trainer name paired with the gatekeeper species and seed. */
export function getGatekeeperTrainerName(seed: number, speciesId: string): string {
  const index = hashString(`gatekeeper-trainer:${seed}:${speciesId}`) % TRAINER_NAMES.length;
  return TRAINER_NAMES[index] ?? TRAINER_NAMES[0];
}

/** Display name of the gatekeeper species for a seed. */
export function getGatekeeperName(seed: number): string {
  const speciesId = getGatekeeperSpecies(seed);
  return MONSTERS[speciesId]?.name ?? 'Gatekeeper';
}
