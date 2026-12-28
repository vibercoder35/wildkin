import type { AssistOptions, RunState } from './types';

/** Extra max HP multiplier for the More Party Health assist. */
export const ASSIST_EXTRA_HP_MULTIPLIER = 1.25;
/** Enemy attack damage multiplier for the Weaker Enemies assist. */
export const ASSIST_ENEMY_DAMAGE_MULTIPLIER = 0.75;

export function normalizeAssists(raw?: Partial<AssistOptions> | null): AssistOptions {
  return {
    extraHp: Boolean(raw?.extraHp),
    softerEnemies: Boolean(raw?.softerEnemies),
  };
}

export function hasAnyAssist(assists: AssistOptions | undefined | null): boolean {
  return Boolean(assists?.extraHp || assists?.softerEnemies);
}

/** True when any help option is active. Such runs are kept out of scored records. */
export function isAssistedRun(run: Pick<RunState, 'assists'>): boolean {
  return hasAnyAssist(run.assists);
}

/** True for Assisted, Daily archive and Daily practice runs. They never set scored records. */
export function isUnscoredRun(run: Pick<RunState, 'assists' | 'dailyPractice' | 'dailyArchive'>): boolean {
  return isAssistedRun(run) || Boolean(run.dailyPractice || run.dailyArchive);
}

/** Party max HP after the assist multiplier, rounded to a whole number. */
export function assistPartyMaxHp(baseMaxHp: number, assists: AssistOptions | undefined | null): number {
  const safe = Math.max(1, Math.floor(baseMaxHp));
  const options = normalizeAssists(assists);
  return options.extraHp ? Math.max(1, Math.round(safe * ASSIST_EXTRA_HP_MULTIPLIER)) : safe;
}

/** Damage multiplier applied to enemy attacks (0.75 with Weaker Enemies, else 1). */
export function assistEnemyDamageMultiplier(assists: AssistOptions | undefined | null): number {
  return normalizeAssists(assists).softerEnemies ? ASSIST_ENEMY_DAMAGE_MULTIPLIER : 1;
}

export interface AssistDescription {
  id: keyof AssistOptions;
  label: string;
  description: string;
}

export const ASSIST_OPTIONS: AssistDescription[] = [
  {
    id: 'extraHp',
    label: 'More party health',
    description: 'Party wildkin start with 25% more max HP and current HP. New recruits also join with the boost.',
  },
  {
    id: 'softerEnemies',
    label: 'Weaker enemies',
    description: 'Enemy attacks deal 25% less damage.',
  },
];

export function describeActiveAssists(assists: AssistOptions | undefined | null): string[] {
  const options = normalizeAssists(assists);
  return ASSIST_OPTIONS.filter((item) => options[item.id]).map((item) => item.label);
}
