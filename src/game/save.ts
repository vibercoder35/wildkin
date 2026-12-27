import { MONSTERS, STARTER_IDS } from '../data/monsters';
import { mixSeed } from './rng';
import type { DailyResult, MetaState, RunState, StarterRecord } from './types';
import { MAX_OATH, META_KEY, RUN_KEY, SAVE_VERSION } from './types';

/** Format marker for save files and save codes. */
export const SAVE_EXPORT_FORMAT = 'wildkin-save';

const DEFAULT_STARTERS = ['emberkit', 'tidepaw', 'mossling'];
const ACTIVE_PHASES = ['map', 'battle', 'reward', 'rest', 'shop', 'event'];
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function storageAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage);
  } catch {
    return false;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nonNegativeInt(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : fallback;
}

function isSpeciesId(value: unknown): value is string {
  return typeof value === 'string' && Boolean(MONSTERS[value]);
}

/* ----------------------------- Meta ------------------------------- */

export function createDefaultMeta(): MetaState {
  return {
    unlockedStarters: [...DEFAULT_STARTERS],
    bestScore: 0,
    runsPlayed: 0,
    runsWon: 0,
    highestFloor: 0,
    totalCaught: 0,
    lastStarterId: 'emberkit',
    muted: false,
    seenSpecies: [],
    caughtSpecies: [],
    starterRecords: {},
    oathUnlocked: 0,
    dailyResults: {},
  };
}

/**
 * Turn partial, old-version, or imported meta data into a complete MetaState.
 * Missing or damaged fields fall back to safe defaults, so v1 saves upgrade
 * without losing records.
 */
export function normalizeMeta(value: unknown): MetaState {
  const base = createDefaultMeta();
  if (!isRecord(value)) return base;

  const unlocked = Array.isArray(value.unlockedStarters)
    ? value.unlockedStarters.filter((id): id is string => typeof id === 'string' && STARTER_IDS.includes(id))
    : [];
  const unlockedStarters = Array.from(new Set([...DEFAULT_STARTERS, ...unlocked]));

  const speciesList = (raw: unknown): string[] => {
    if (!Array.isArray(raw)) return [];
    return Array.from(new Set(raw.filter(isSpeciesId)));
  };

  const caughtList = speciesList(value.caughtSpecies).filter((id) => {
    const def = MONSTERS[id];
    return Boolean(def && def.role === 'wild' && def.recruitable);
  });
  const seenSpecies = Array.from(new Set([...speciesList(value.seenSpecies), ...caughtList]));
  const caughtSpecies = caughtList;

  const starterRecords: Record<string, StarterRecord> = {};
  if (isRecord(value.starterRecords)) {
    for (const id of STARTER_IDS) {
      const raw = value.starterRecords[id];
      if (!isRecord(raw)) continue;
      starterRecords[id] = {
        runs: nonNegativeInt(raw.runs),
        wins: nonNegativeInt(raw.wins),
        bestScore: nonNegativeInt(raw.bestScore),
        bestFloor: nonNegativeInt(raw.bestFloor),
      };
    }
  }

  const dailyResults: Record<string, DailyResult> = {};
  if (isRecord(value.dailyResults)) {
    for (const [key, raw] of Object.entries(value.dailyResults)) {
      if (!DATE_KEY_PATTERN.test(key) || !isRecord(raw)) continue;
      const starterId =
        typeof raw.starterId === 'string' && STARTER_IDS.includes(raw.starterId) ? raw.starterId : base.lastStarterId;
      dailyResults[key] = {
        date: key,
        starterId,
        score: nonNegativeInt(raw.score),
        floor: nonNegativeInt(raw.floor),
        won: Boolean(raw.won),
      };
    }
    const dateKeys = Object.keys(dailyResults).sort();
    while (dateKeys.length > 60) {
      const oldest = dateKeys.shift();
      if (oldest) delete dailyResults[oldest];
    }
  }

  const lastStarterId =
    typeof value.lastStarterId === 'string' && STARTER_IDS.includes(value.lastStarterId)
      ? value.lastStarterId
      : base.lastStarterId;

  const oathUnlocked = Math.max(0, Math.min(MAX_OATH, nonNegativeInt(value.oathUnlocked)));

  return {
    unlockedStarters,
    bestScore: nonNegativeInt(value.bestScore, base.bestScore),
    runsPlayed: nonNegativeInt(value.runsPlayed, base.runsPlayed),
    runsWon: nonNegativeInt(value.runsWon, base.runsWon),
    highestFloor: nonNegativeInt(value.highestFloor, base.highestFloor),
    totalCaught: nonNegativeInt(value.totalCaught, base.totalCaught),
    lastStarterId,
    muted: Boolean(value.muted),
    seenSpecies,
    caughtSpecies,
    starterRecords,
    oathUnlocked,
    dailyResults,
  };
}

export function loadMeta(): MetaState {
  if (!storageAvailable()) return createDefaultMeta();
  try {
    const raw = window.localStorage.getItem(META_KEY);
    if (!raw) return createDefaultMeta();
    return normalizeMeta(JSON.parse(raw));
  } catch {
    return createDefaultMeta();
  }
}

export function saveMeta(meta: MetaState): void {
  if (!storageAvailable()) return;
  try {
    window.localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    /* Storage may be full or blocked (private mode). The game still works in memory. */
  }
}

/* ------------------------------ Run ------------------------------- */

/**
 * Validate a saved run and upgrade older versions to SAVE_VERSION.
 * Returns null when the data is damaged or from a newer version.
 *
 * v1 → v2 adds: oath, isDaily, rngState, seenSpecies, caughtSpecies.
 */
export function migrateRun(value: unknown): RunState | null {
  if (!isRecord(value)) return null;
  const version = value.version;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1 || version > SAVE_VERSION) return null;

  const run: Record<string, unknown> = structuredClone(value);

  if (version === 1) {
    const seed = typeof run.seed === 'number' ? run.seed >>> 0 : 0;
    if (typeof run.seed === 'number') run.seed = seed;
    run.oath = 0;
    run.isDaily = false;
    run.rngState = mixSeed((seed ^ 0xa5a5a5a5) >>> 0);

    const seen = new Set<string>();
    const caught = new Set<string>();
    if (isRecord(run.battle) && isRecord(run.battle.enemy) && isSpeciesId(run.battle.enemy.speciesId)) {
      seen.add(run.battle.enemy.speciesId);
    }
    const collect = (list: unknown): void => {
      if (!Array.isArray(list)) return;
      for (const member of list) {
        if (!isRecord(member) || typeof member.speciesId !== 'string') continue;
        const def = MONSTERS[member.speciesId];
        if (!def || def.role === 'starter') continue;
        seen.add(def.id);
        if (def.role === 'wild' && def.recruitable) caught.add(def.id);
      }
    };
    collect(run.party);
    collect(run.reserve);
    run.seenSpecies = Array.from(seen);
    run.caughtSpecies = Array.from(caught);
    run.version = 2;
  }

  // Backfill fields added in v2, in case a hand-edited or partial save omits them.
  if (typeof run.oath !== 'number' || !Number.isFinite(run.oath)) run.oath = 0;
  run.oath = Math.max(0, Math.min(MAX_OATH, Math.floor(run.oath as number)));
  if (typeof run.isDaily !== 'boolean') run.isDaily = false;
  if (run.dailyDate !== undefined && typeof run.dailyDate !== 'string') delete run.dailyDate;
  if (typeof run.seed === 'number' && Number.isFinite(run.seed)) run.seed = run.seed >>> 0;
  if (typeof run.rngState !== 'number' || !Number.isFinite(run.rngState)) {
    const seed = typeof run.seed === 'number' ? run.seed : 0;
    run.rngState = mixSeed((seed ^ 0xa5a5a5a5) >>> 0);
  }
  if (!Array.isArray(run.seenSpecies)) run.seenSpecies = [];
  if (!Array.isArray(run.caughtSpecies)) run.caughtSpecies = [];
  if (typeof run.gold === 'number' && Number.isFinite(run.gold)) run.gold = Math.max(0, Math.floor(run.gold));

  // Structural validation so a corrupt save cannot crash the app.
  if (typeof run.phase !== 'string' || typeof run.starterId !== 'string') return null;
  if (!Array.isArray(run.party) || run.party.length === 0) return null;
  if (!Array.isArray(run.deck) || run.deck.length === 0) return null;
  if (!Array.isArray(run.reserve) || !Array.isArray(run.relics) || !Array.isArray(run.path)) return null;
  if (!isRecord(run.map) || !Array.isArray(run.map.rows) || !isRecord(run.map.nodes)) return null;
  if (!isRecord(run.shops) || typeof run.nextUid !== 'number') return null;
  if (typeof run.gold !== 'number' || typeof run.seed !== 'number') return null;
  if (!Number.isFinite(run.rngState)) return null;
  if ((run.phase === 'battle' || run.phase === 'reward') && run.battle && !isRecord(run.battle)) return null;
  if (run.phase === 'battle' && !run.battle) return null;
  if (run.phase === 'reward' && !run.reward) return null;
  if (run.phase === 'shop' && !run.shop) return null;
  if (run.phase === 'event' && !run.eventVisit) return null;
  if (!ACTIVE_PHASES.includes(run.phase) && run.phase !== 'won' && run.phase !== 'lost') return null;

  run.version = SAVE_VERSION;
  return run as unknown as RunState;
}

/** Basic structural validation so a corrupt save cannot crash the app. */
export function isValidRun(value: unknown): value is RunState {
  return migrateRun(value) !== null;
}

export function loadRun(): RunState | null {
  if (!storageAvailable()) return null;
  try {
    const raw = window.localStorage.getItem(RUN_KEY);
    if (!raw) return null;
    return migrateRun(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveRun(run: RunState | null): void {
  if (!storageAvailable()) return;
  try {
    if (!run) {
      window.localStorage.removeItem(RUN_KEY);
      return;
    }
    window.localStorage.setItem(RUN_KEY, JSON.stringify(run));
  } catch {
    /* Ignore quota / privacy errors. */
  }
}

export function clearRun(): void {
  if (!storageAvailable()) return;
  try {
    window.localStorage.removeItem(RUN_KEY);
  } catch {
    /* ignore */
  }
}

export function clearAllSaves(): void {
  if (!storageAvailable()) return;
  try {
    window.localStorage.removeItem(RUN_KEY);
    window.localStorage.removeItem(META_KEY);
  } catch {
    /* ignore */
  }
}

/* ------------------------ Export / import ------------------------- */

export interface SaveExportFile {
  format: typeof SAVE_EXPORT_FORMAT;
  version: number;
  exportedAt: string;
  meta: MetaState;
  run: RunState | null;
}

/** One text code that holds meta records and the active climb (if any). */
export function exportSaveText(meta: MetaState, run: RunState | null): string {
  const activeRun = run && run.phase !== 'won' && run.phase !== 'lost' ? migrateRun(run) : null;
  const payload: SaveExportFile = {
    format: SAVE_EXPORT_FORMAT,
    version: SAVE_VERSION,
    exportedAt: new Date().toISOString(),
    meta: normalizeMeta(meta),
    run: activeRun,
  };
  return JSON.stringify(payload);
}

export type ImportedSaveResult =
  | { ok: true; meta: MetaState; run: RunState | null }
  | { ok: false; error: string };

/** Parse a pasted save code or uploaded save file. Never throws. */
export function parseImportedSave(raw: string): ImportedSaveResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.trim());
  } catch {
    return { ok: false, error: 'This is not a Wildkin save code. Paste the full code or choose a save file.' };
  }
  if (!isRecord(parsed) || parsed.format !== SAVE_EXPORT_FORMAT) {
    return { ok: false, error: 'This is not a Wildkin save file.' };
  }
  if (typeof parsed.version !== 'number' || parsed.version < 1 || parsed.version > SAVE_VERSION) {
    return { ok: false, error: 'This save comes from a different version of Wildkin and cannot be restored here.' };
  }
  if (!isRecord(parsed.meta)) {
    return { ok: false, error: 'This save file is missing its records.' };
  }

  let run: RunState | null = null;
  if (parsed.run !== null && parsed.run !== undefined) {
    const migrated = migrateRun(parsed.run);
    if (!migrated) {
      return { ok: false, error: 'The active climb in this save is damaged and cannot be restored.' };
    }
    run = migrated.phase === 'won' || migrated.phase === 'lost' ? null : migrated;
  }

  return { ok: true, meta: normalizeMeta(parsed.meta), run };
}
