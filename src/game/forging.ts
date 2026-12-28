import { FORGED_RELIC_IDS, RELICS } from '../data/relics';
import type { RelicDef, RunState } from './types';

/** A shop recipe that fuses two base held items into one forged held item. */
export interface ForgeRecipe {
  id: string;
  name: string;
  resultRelicId: string;
  ingredients: [string, string];
  blurb: string;
}

/**
 * Five evolved held items. Each fuses two related base items and can be made
 * once per run at a wandering shop.
 */
export const FORGE_RECIPES: ForgeRecipe[] = [
  {
    id: 'forge_cinder_crown',
    name: 'Cinder Crown',
    resultRelicId: 'cinder_crown',
    ingredients: ['ember_charm', 'slow_ember'],
    blurb: 'Bank the forge’s heat into a crown that sharpens Fire and deepens Burn.',
  },
  {
    id: 'forge_tidal_bloom',
    name: 'Tidal Bloom',
    resultRelicId: 'tidal_bloom',
    ingredients: ['tide_locket', 'dew_moss'],
    blurb: 'Bind tidewater and dewmoss into a bloom that strengthens Water and mends the party.',
  },
  {
    id: 'forge_ironbark_heart',
    name: 'Ironbark Heart',
    resultRelicId: 'ironbark_heart',
    ingredients: ['moss_clasp', 'bark_shield'],
    blurb: 'Grow a living shield from moss and bark that sharpens Grass and braces for battle.',
  },
  {
    id: 'forge_storm_lantern',
    name: 'Storm Lantern',
    resultRelicId: 'storm_lantern',
    ingredients: ['storm_coil', 'storm_battery'],
    blurb: 'Seal a first spark inside copper coils to empower Electric and open each fight with Energy.',
  },
  {
    id: 'forge_hearth_pearl',
    name: 'Hearth Pearl',
    resultRelicId: 'hearth_pearl',
    ingredients: ['hearth_tea', 'heartwood_core'],
    blurb: 'Steep heartwood in hearthleaf tea to deepen rest and strengthen the whole party.',
  },
];

export const FORGE_RECIPE_IDS: string[] = FORGE_RECIPES.map((recipe) => recipe.id);

export function getForgeRecipe(id: string | null | undefined): ForgeRecipe | null {
  if (!id) return null;
  return FORGE_RECIPES.find((recipe) => recipe.id === id) ?? null;
}

export function isForgeRecipeId(value: unknown): value is string {
  return typeof value === 'string' && FORGE_RECIPE_IDS.includes(value);
}

export function isForgedRelicId(id: string | null | undefined): boolean {
  return typeof id === 'string' && FORGED_RELIC_IDS.includes(id);
}

export function getForgedRelicIds(): string[] {
  return [...FORGED_RELIC_IDS];
}

/** Resolve a recipe's two ingredient ids to their held-item definitions. */
export function getRecipeIngredients(recipe: ForgeRecipe): [RelicDef, RelicDef] {
  const first = RELICS[recipe.ingredients[0]];
  const second = RELICS[recipe.ingredients[1]];
  if (!first) throw new Error(`Unknown forge ingredient: ${recipe.ingredients[0]}`);
  if (!second) throw new Error(`Unknown forge ingredient: ${recipe.ingredients[1]}`);
  return [first, second];
}

/** Ingredients the run does not own yet, in recipe order, as held-item names. */
export function getMissingIngredients(run: Pick<RunState, 'relics'>, recipe: ForgeRecipe): string[] {
  const owned = new Set(Array.isArray(run.relics) ? run.relics : []);
  return getRecipeIngredients(recipe)
    .filter((ingredient) => !owned.has(ingredient.id))
    .map((ingredient) => ingredient.name);
}

export interface ForgeCheck {
  ok: boolean;
  reason?: string;
}

/**
 * Check whether the run can forge this recipe right now. Pure: never mutates run.
 * Item forging is limited to once per run.
 */
export function canForgeRecipe(run: Pick<RunState, 'relics' | 'forgeUsed'>, recipeId: string): ForgeCheck {
  const recipe = getForgeRecipe(recipeId);
  if (!recipe) return { ok: false, reason: 'Unknown forge recipe' };
  if (run.forgeUsed) return { ok: false, reason: 'Forge already used this run' };
  if (Array.isArray(run.relics) && run.relics.includes(recipe.resultRelicId)) {
    return { ok: false, reason: 'Already forged' };
  }
  const missing = getMissingIngredients(run, recipe);
  if (missing.length > 0) {
    return { ok: false, reason: `Missing ${missing.join(', ')}` };
  }
  return { ok: true };
}

/** Recipe ids the run can forge now, in catalog order. */
export function getForgeableRecipeIds(run: Pick<RunState, 'relics' | 'forgeUsed'>): string[] {
  return FORGE_RECIPE_IDS.filter((id) => canForgeRecipe(run, id).ok);
}
