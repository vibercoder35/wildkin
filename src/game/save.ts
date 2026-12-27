import type { MetaState, RunState } from './types';
import { META_KEY, RUN_KEY, SAVE_VERSION } from './types';

const DEFAULT_STARTERS = ['emberkit', 'tidepaw', 'mossling'];

function storageAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage);
  } catch {
    return false;
  }
}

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
  };
}

export function loadMeta(): MetaState {
  const base = createDefaultMeta();
  if (!storageAvailable()) return base;
  try {
    const raw = window.localStorage.getItem(META_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<MetaState> | null;
    if (!parsed || typeof parsed !== 'object') return base;

    const unlocked = Array.isArray(parsed.unlockedStarters)
      ? parsed.unlockedStarters.filter((id): id is string => typeof id === 'string')
      : [];
    const unlockedStarters = Array.from(new Set([...DEFAULT_STARTERS, ...unlocked]));
    const num = (value: unknown, fallback: number): number =>
      typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;

    return {
      unlockedStarters,
      bestScore: Math.floor(num(parsed.bestScore, base.bestScore)),
      runsPlayed: Math.floor(num(parsed.runsPlayed, base.runsPlayed)),
      runsWon: Math.floor(num(parsed.runsWon, base.runsWon)),
      highestFloor: Math.floor(num(parsed.highestFloor, base.highestFloor)),
      totalCaught: Math.floor(num(parsed.totalCaught, base.totalCaught)),
      lastStarterId:
        typeof parsed.lastStarterId === 'string' && parsed.lastStarterId.length > 0
          ? parsed.lastStarterId
          : base.lastStarterId,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return base;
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Basic structural validation so a corrupt save cannot crash the app. */
export function isValidRun(value: unknown): value is RunState {
  if (!isRecord(value)) return false;
  if (value.version !== SAVE_VERSION) return false;
  if (typeof value.phase !== 'string' || typeof value.starterId !== 'string') return false;
  if (!Array.isArray(value.party) || value.party.length === 0) return false;
  if (!Array.isArray(value.deck) || value.deck.length === 0) return false;
  if (!Array.isArray(value.reserve) || !Array.isArray(value.relics) || !Array.isArray(value.path)) return false;
  if (!isRecord(value.map) || !Array.isArray(value.map.rows) || !isRecord(value.map.nodes)) return false;
  if (!isRecord(value.shops) || typeof value.nextUid !== 'number') return false;
  if (typeof value.gold !== 'number' || typeof value.seed !== 'number') return false;
  if ((value.phase === 'battle' || value.phase === 'reward') && value.battle && !isRecord(value.battle)) return false;
  if (value.phase === 'battle' && !value.battle) return false;
  if (value.phase === 'reward' && !value.reward) return false;
  if (value.phase === 'shop' && !value.shop) return false;
  if (value.phase === 'event' && !value.eventVisit) return false;
  return true;
}

export function loadRun(): RunState | null {
  if (!storageAvailable()) return null;
  try {
    const raw = window.localStorage.getItem(RUN_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidRun(parsed) ? parsed : null;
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
