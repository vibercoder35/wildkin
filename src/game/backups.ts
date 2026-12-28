import { exportSaveText, parseImportedSave } from './save';
import type { MetaState, RunState } from './types';

/** localStorage key for rolling automatic backups. */
export const BACKUP_KEY = 'wildkin.backups.v1';
/** Number of recent backups kept. */
export const BACKUP_LIMIT = 3;
/** Minimum gap between automatic (non-forced) backups. */
export const BACKUP_MIN_INTERVAL_MS = 8000;

export type BackupReason = 'auto' | 'before-replace' | 'before-abandon' | 'before-import' | 'before-restore';

export const BACKUP_REASONS: BackupReason[] = [
  'auto',
  'before-replace',
  'before-abandon',
  'before-import',
  'before-restore',
];

export interface SaveBackup {
  id: string;
  savedAt: number;
  reason: BackupReason;
  activeRunId: string | null;
  meta: MetaState;
  runs: RunState[];
}

export interface RecordBackupInput {
  meta: MetaState;
  runs: RunState[];
  activeRunId?: string | null;
  reason: BackupReason;
  /** Skip the minimum-interval check. Still skips an identical latest backup. */
  force?: boolean;
  /** Test hook; defaults to Date.now(). */
  now?: number;
}

/* ----------------------------- Helpers ---------------------------- */

interface StoredBackup {
  id: string;
  savedAt: number;
  reason: BackupReason;
  activeRunId: string | null;
  payload: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function storageAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage);
  } catch {
    return false;
  }
}

function readStoredBackups(): StoredBackup[] {
  if (!storageAvailable()) return [];
  try {
    const raw = window.localStorage.getItem(BACKUP_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is StoredBackup => {
      if (!isRecord(item)) return false;
      if (typeof item.id !== 'string' || item.id.length === 0) return false;
      if (typeof item.savedAt !== 'number' || !Number.isFinite(item.savedAt) || item.savedAt < 0) return false;
      if (!BACKUP_REASONS.includes(item.reason as BackupReason)) return false;
      if (!isRecord(item.payload)) return false;
      return true;
    });
  } catch {
    return [];
  }
}

function writeStoredBackups(records: StoredBackup[]): void {
  if (!storageAvailable()) return;
  try {
    window.localStorage.setItem(BACKUP_KEY, JSON.stringify(records.slice(0, BACKUP_LIMIT)));
  } catch {
    /* Storage may be full or blocked. Backups are best-effort. */
  }
}

function parseStoredBackup(raw: StoredBackup): SaveBackup | null {
  try {
    const parsed = parseImportedSave(JSON.stringify(raw.payload));
    if (!parsed.ok) return null;
    const runs = parsed.runs.filter((run) => run.phase !== 'won' && run.phase !== 'lost');
    const activeRunId =
      typeof raw.activeRunId === 'string' && runs.some((run) => run.id === raw.activeRunId)
        ? raw.activeRunId
        : runs[0]?.id ?? null;
    return {
      id: raw.id,
      savedAt: raw.savedAt,
      reason: raw.reason,
      activeRunId,
      meta: parsed.meta,
      runs,
    };
  } catch {
    return null;
  }
}

function fingerprint(meta: MetaState, runs: RunState[], activeRunId: string | null): string {
  return JSON.stringify({ activeRunId, meta, runs });
}

function toStored(backup: SaveBackup): StoredBackup {
  const payload: unknown = JSON.parse(exportSaveText(backup.meta, backup.runs));
  return {
    id: backup.id,
    savedAt: backup.savedAt,
    reason: backup.reason,
    activeRunId: backup.activeRunId,
    payload,
  };
}

/* ------------------------------ Public API ------------------------ */

/** Valid saved backups, newest first. Damaged records are ignored. */
export function loadSaveBackups(): SaveBackup[] {
  const out: SaveBackup[] = [];
  for (const raw of readStoredBackups()) {
    const parsed = parseStoredBackup(raw);
    if (parsed) out.push(parsed);
  }
  out.sort((a, b) => b.savedAt - a.savedAt);
  return out.slice(0, BACKUP_LIMIT);
}

/**
 * Save one rolling backup. Non-forced calls are skipped when the newest backup
 * is younger than BACKUP_MIN_INTERVAL_MS. An identical latest state is never
 * stored twice. Returns the current backup list.
 */
export function recordSaveBackup(input: RecordBackupInput): SaveBackup[] {
  const now = typeof input.now === 'number' && Number.isFinite(input.now) ? Math.max(0, Math.floor(input.now)) : Date.now();
  const reason: BackupReason = BACKUP_REASONS.includes(input.reason) ? input.reason : 'auto';
  const existing = loadSaveBackups();
  const latest = existing[0];
  if (!input.force && latest && now >= latest.savedAt && now - latest.savedAt < BACKUP_MIN_INTERVAL_MS) {
    return existing;
  }
  const activeRuns = (input.runs ?? []).filter((run) => run.phase !== 'won' && run.phase !== 'lost');
  const payload = JSON.parse(exportSaveText(input.meta, activeRuns)) as {
    meta: MetaState;
    runs: RunState[];
  };
  const activeRunId =
    input.activeRunId && payload.runs.some((run) => run.id === input.activeRunId)
      ? input.activeRunId
      : payload.runs[0]?.id ?? null;
  const nextFingerprint = fingerprint(payload.meta, payload.runs, activeRunId);

  if (latest && fingerprint(latest.meta, latest.runs, latest.activeRunId) === nextFingerprint) {
    return existing;
  }

  const sameTimeCount = existing.filter((backup) => backup.savedAt === now).length;
  const id = `bak-${now.toString(36)}-${sameTimeCount + 1}`;
  const record: SaveBackup = { id, savedAt: now, reason, activeRunId, meta: payload.meta, runs: payload.runs };

  if (!storageAvailable()) return [record, ...existing].slice(0, BACKUP_LIMIT);

  const stored: StoredBackup[] = [toStored(record), ...existing.slice(0, BACKUP_LIMIT - 1).map(toStored)];
  writeStoredBackups(stored);
  const saved = loadSaveBackups();
  return saved.some((backup) => backup.id === id) ? saved : [record, ...existing].slice(0, BACKUP_LIMIT);
}

export type RestoreBackupResult =
  | { ok: true; meta: MetaState; runs: RunState[]; activeRunId: string | null }
  | { ok: false; error: string };

/** Read one backup so the game can apply it. This does not change the backup list. */
export function restoreSaveBackup(id: string): RestoreBackupResult {
  const backup = loadSaveBackups().find((item) => item.id === id);
  if (!backup) return { ok: false, error: 'That backup is no longer available.' };
  return { ok: true, meta: backup.meta, runs: backup.runs, activeRunId: backup.activeRunId };
}

export function clearSaveBackups(): void {
  if (!storageAvailable()) return;
  try {
    window.localStorage.removeItem(BACKUP_KEY);
  } catch {
    /* ignore */
  }
}

export function describeBackupReason(reason: BackupReason): string {
  switch (reason) {
    case 'auto':
      return 'Autosave';
    case 'before-replace':
      return 'Before replacing a climb';
    case 'before-abandon':
      return 'Before abandoning a climb';
    case 'before-import':
      return 'Before restoring a save';
    case 'before-restore':
      return 'Before restoring a backup';
  }
}
