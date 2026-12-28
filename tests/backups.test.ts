import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BACKUP_KEY,
  BACKUP_LIMIT,
  BACKUP_MIN_INTERVAL_MS,
  clearSaveBackups,
  describeBackupReason,
  loadSaveBackups,
  recordSaveBackup,
  restoreSaveBackup,
} from '../src/game/backups';
import { createRun } from '../src/game/run';
import { createDefaultMeta } from '../src/game/save';
import type { MetaState, RunState } from '../src/game/types';

function createMemoryStorage() {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => {
      data.clear();
    },
    getItem: (key: string) => (data.has(key) ? data.get(key) ?? null : null),
    key: (index: number) => Array.from(data.keys())[index] ?? null,
    removeItem: (key: string) => {
      data.delete(key);
    },
    setItem: (key: string, value: string) => {
      data.set(key, String(value));
    },
  };
}

function stubStorage() {
  const storage = createMemoryStorage();
  vi.stubGlobal('window', { localStorage: storage });
  return storage;
}

function runWithSeed(seed: number): RunState {
  return createRun('emberkit', { seed });
}

function metaWithScore(score: number): MetaState {
  return { ...createDefaultMeta(), bestScore: score };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('rolling automatic backups', () => {
  it('stores up to three backups, newest first, and caps older ones', () => {
    stubStorage();
    const meta = createDefaultMeta();
    const now = 1_700_000_000_000;

    for (let i = 0; i < 5; i += 1) {
      recordSaveBackup({
        meta: { ...meta, bestScore: i },
        runs: [runWithSeed(100 + i)],
        activeRunId: null,
        reason: 'auto',
        force: true,
        now: now + i * 1000,
      });
    }

    const backups = loadSaveBackups();
    expect(backups).toHaveLength(BACKUP_LIMIT);
    expect(backups.map((backup) => backup.meta.bestScore)).toEqual([4, 3, 2]);
    expect(backups[0].savedAt).toBe(now + 4000);
    expect(backups[0].runs[0].seed).toBe(104);
  });

  it('never stores the same latest state twice and keeps activeRunId when it exists', () => {
    stubStorage();
    const run = runWithSeed(777);
    const first = recordSaveBackup({
      meta: createDefaultMeta(),
      runs: [run],
      activeRunId: run.id,
      reason: 'auto',
      force: true,
      now: 5000,
    });
    expect(first).toHaveLength(1);
    expect(first[0].activeRunId).toBe(run.id);

    const second = recordSaveBackup({
      meta: createDefaultMeta(),
      runs: [run],
      activeRunId: run.id,
      reason: 'before-abandon',
      force: true,
      now: 6000,
    });
    expect(second).toHaveLength(1);
    expect(second[0].savedAt).toBe(5000);
  });

  it('throttles automatic backups but always keeps forced pre-change backups', () => {
    stubStorage();
    const meta = createDefaultMeta();
    const base = 10_000;

    recordSaveBackup({ meta, runs: [runWithSeed(1)], reason: 'auto', force: true, now: base });
    const throttled = recordSaveBackup({
      meta,
      runs: [runWithSeed(2)],
      reason: 'auto',
      now: base + 1000,
    });
    expect(throttled).toHaveLength(1);
    expect(throttled[0].runs[0].seed).toBe(1);

    recordSaveBackup({
      meta,
      runs: [runWithSeed(2)],
      reason: 'before-abandon',
      force: true,
      now: base + 1500,
    });
    let backups = loadSaveBackups();
    expect(backups).toHaveLength(2);
    expect(backups[0].runs[0].seed).toBe(2);
    expect(backups[0].reason).toBe('before-abandon');

    recordSaveBackup({
      meta,
      runs: [runWithSeed(3)],
      reason: 'auto',
      now: base + BACKUP_MIN_INTERVAL_MS + 1500,
    });
    backups = loadSaveBackups();
    expect(backups).toHaveLength(3);
    expect(backups[0].runs[0].seed).toBe(3);
  });

  it('keeps only active climbs in backups and restores meta, climbs and active id', () => {
    stubStorage();
    const finished: RunState = { ...runWithSeed(4), phase: 'won' };
    const active = runWithSeed(5);
    recordSaveBackup({
      meta: metaWithScore(900),
      runs: [finished, active],
      activeRunId: active.id,
      reason: 'before-import',
      force: true,
      now: 20_000,
    });

    const backups = loadSaveBackups();
    expect(backups).toHaveLength(1);
    expect(backups[0].runs.map((run) => run.seed)).toEqual([5]);
    expect(backups[0].meta.bestScore).toBe(900);

    const id = backups[0].id;
    const restored = restoreSaveBackup(id);
    expect(restored.ok).toBe(true);
    if (!restored.ok) return;
    expect(restored.meta.bestScore).toBe(900);
    expect(restored.runs.map((run) => run.seed)).toEqual([5]);
    expect(restored.activeRunId).toBe(active.id);
  });

  it('returns a clear error when a backup is missing', () => {
    stubStorage();
    expect(restoreSaveBackup('missing')).toEqual({ ok: false, error: 'That backup is no longer available.' });
  });

  it('ignores corrupt storage and works when storage throws', () => {
    const storage = stubStorage();
    storage.setItem(BACKUP_KEY, '{broken json');
    expect(loadSaveBackups()).toEqual([]);

    storage.setItem(BACKUP_KEY, JSON.stringify([{ id: 'bad' }, { id: 'bad2', savedAt: 1, reason: 'auto', payload: {} }]));
    expect(loadSaveBackups()).toEqual([]);

    const throwing = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    vi.stubGlobal('window', { localStorage: throwing });
    expect(loadSaveBackups()).toEqual([]);
    expect(() =>
      recordSaveBackup({ meta: createDefaultMeta(), runs: [runWithSeed(8)], reason: 'auto', force: true, now: 1 }),
    ).not.toThrow();
    expect(() => clearSaveBackups()).not.toThrow();
  });

  it('clears backups and describes each reason for the UI', () => {
    const storage = stubStorage();
    recordSaveBackup({ meta: createDefaultMeta(), runs: [runWithSeed(9)], reason: 'auto', force: true, now: 1 });
    expect(loadSaveBackups()).toHaveLength(1);
    clearSaveBackups();
    expect(loadSaveBackups()).toEqual([]);
    expect(storage.getItem(BACKUP_KEY)).toBeNull();

    expect(describeBackupReason('auto')).toBe('Autosave');
    expect(describeBackupReason('before-replace')).toBe('Before replacing a climb');
    expect(describeBackupReason('before-abandon')).toBe('Before abandoning a climb');
    expect(describeBackupReason('before-import')).toBe('Before restoring a save');
    expect(describeBackupReason('before-restore')).toBe('Before restoring a backup');
  });
});
