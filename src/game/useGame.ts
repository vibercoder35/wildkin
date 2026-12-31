import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from '../audio/sound';
import { music } from '../audio/music';
import {
  loadActiveRunId,
  loadMeta,
  loadRuns,
  parseImportedSave,
  saveActiveRunId,
  saveMeta,
  saveRuns,
} from './save';
import {
  acceptPact,
  buyCard,
  buyRelic,
  catchAction,
  chooseEventOption,
  chooseRewardCard,
  chooseRewardRelic,
  chooseSummitBoonAction,
  continueFromVictory,
  continueSummit,
  createRun,
  declinePacts,
  endTurnAction,
  finalizeRun,
  forgeRelic,
  leaveEvent,
  leaveLandmark,
  leaveSummitStop,
  leaveReward,
  leaveShop,
  playCardAction,
  resolveEnemyTurnAction,
  resolveLandmarkAction,
  resolveSummitStopAction,
  restHeal,
  restUpgrade,
  selectNode,
  shopRemoveCard,
  switchActiveAction,
} from './run';
import { setTargetAction } from './combat';
import { applyBondEvents, getBondLevel, getBondLevelsSnapshot, mergeCodexDiscoveries } from './progression';
import { applyRunStats } from './runStats';
import { evaluateMilestones, getMilestoneDef } from './milestones';
import { getTip } from './tips';
import { recordSaveBackup, restoreSaveBackup } from './backups';
import { getUtcDateKey } from './seed';
import { GAUNTLET_IDLE_GAP_MS } from './gauntlet';
import type {
  BondLevelUp,
  CombatEvent,
  GameSettings,
  MetaState,
  RunState,
  StartRunOptions,
  UpgradePathId,
} from './types';
import { MAX_RUN_SLOTS } from './types';

export interface GameState {
  meta: MetaState;
  /** Saved climb slots. A finished climb stays here only while its result screen is open. */
  runs: RunState[];
  activeRunId: string | null;
  /** The active climb (or the finished climb whose result screen is showing). */
  run: RunState | null;
}

export interface GameResult {
  run: RunState | null;
  events: CombatEvent[];
}

export type ImportSaveResult = { ok: true } | { ok: false; error: string };
export type RestoreBackupActionResult = { ok: true } | { ok: false; error: string };

export interface GameActions {
  newRun: (starterId: string, options?: StartRunOptions, replaceRunId?: string) => void;
  selectRun: (runId: string) => void;
  deleteRun: (runId: string) => void;
  importSave: (raw: string) => ImportSaveResult;
  abandonRun: () => void;
  toggleMute: () => void;
  updateSettings: (partial: Partial<GameSettings>) => void;
  setTutorialDone: (done: boolean) => void;
  markTipSeen: (tipId: string) => void;
  setTitle: (milestoneId: string | null) => void;
  restoreBackup: (backupId: string) => RestoreBackupActionResult;
  unlockAudio: () => void;
  selectNode: (nodeId: string) => GameResult;
  playCard: (handIndex: number) => GameResult;
  switchActive: (targetUid: string) => GameResult;
  setTarget: (enemyIndex: number) => GameResult;
  catchMonster: () => GameResult;
  endTurn: () => GameResult;
  resolveEnemyTurn: () => GameResult;
  continueFromVictory: () => GameResult;
  chooseReward: (cardId: string | null) => GameResult;
  chooseRewardRelic: (relicId: string | null) => GameResult;
  leaveReward: () => GameResult;
  acceptPact: (pactId: string) => GameResult;
  declinePacts: () => GameResult;
  restHeal: () => GameResult;
  restUpgrade: (cardUid: string, upgradePath?: UpgradePathId) => GameResult;
  chooseEventOption: (optionId: string) => GameResult;
  leaveEvent: () => GameResult;
  buyRelic: (relicId: string) => GameResult;
  buyCard: (cardId: string) => GameResult;
  shopRemoveCard: (cardUid: string) => GameResult;
  forgeRelic: (recipeId: string) => GameResult;
  leaveShop: () => GameResult;
  resolveLandmark: (optionId: string, cardUid?: string) => GameResult;
  leaveLandmark: () => GameResult;
  resolveSummitStop: (boonId: string) => GameResult;
  leaveSummitStop: () => GameResult;
  chooseSummitBoon: (boonId: string) => GameResult;
  continueSummit: () => GameResult;
}

const EMPTY_RESULT: GameResult = { run: null, events: [] };

function isActiveRun(run: RunState): boolean {
  return run.phase !== 'won' && run.phase !== 'lost';
}

function buildState(meta: MetaState, runs: RunState[], preferredId: string | null): GameState {
  const run = (preferredId ? runs.find((item) => item.id === preferredId) : null) ?? runs[0] ?? null;
  return { meta, runs, activeRunId: run?.id ?? null, run };
}

function loadInitialState(): GameState {
  let meta = loadMeta();
  const loaded = loadRuns();
  let changed = false;
  const runs = loaded.map((run) => {
    if (!isActiveRun(run) && !run.resultRecorded) {
      const fin = finalizeRun(run, meta);
      meta = fin.meta;
      changed = true;
      return fin.run;
    }
    return run;
  });
  let activeRunId = loadActiveRunId();
  if (!activeRunId || !runs.some((run) => run.id === activeRunId)) {
    activeRunId = changed ? runs[runs.length - 1]?.id ?? null : runs[0]?.id ?? null;
  }
  // Retroactively grant any milestones the stored records already qualify for.
  meta = evaluateMilestones(meta, Date.now()).meta;
  return buildState(meta, runs, activeRunId);
}

/**
 * Fold one action's events into bond progress, Field Guide codex, and Climb report stats,
 * then finalize a newly finished run exactly once. Stats are applied before finalizeRun so
 * the final action's events (such as a fatal enemy hit) are kept in the run and its recap.
 * Exported for focused tests.
 */
export function settleRunAction(
  prevMeta: MetaState,
  raw: GameResult,
  now: number = Date.now(),
): { run: RunState | null; meta: MetaState } {
  let run = raw.run;
  let meta = prevMeta;
  if (!run) return { run: null, meta };

  // Gauntlet runs are separate short sessions: they do not change bond progress or codex discoveries.
  const isGauntlet = Boolean(run.gauntlet);
  // Count active gauntlet time between actions, but skip long idle or offline gaps.
  if (isGauntlet && run.gauntlet && !run.resultRecorded) {
    const g = run.gauntlet;
    if (typeof g.elapsedMs === 'number' && typeof g.lastTickAt === 'number') {
      const gap = now - g.lastTickAt;
      const activeGap = gap > 0 && gap <= GAUNTLET_IDLE_GAP_MS ? gap : 0;
      run = { ...run, gauntlet: { ...g, elapsedMs: g.elapsedMs + activeGap, lastTickAt: now } };
    }
  }
  // Keep bond progress, Field Guide discoveries and codex live during the run.
  const bondEvents = isGauntlet
    ? []
    : raw.events.filter((event): event is Extract<CombatEvent, { type: 'bond' }> => event.type === 'bond');
  if (bondEvents.length > 0) {
    const beforeLevels = new Map<string, number>();
    for (const event of bondEvents) {
      if (!beforeLevels.has(event.speciesId)) {
        beforeLevels.set(event.speciesId, getBondLevel(meta.bonds?.[event.speciesId] ?? 0));
      }
    }
    const previousBonds = meta.bonds;
    meta = applyBondEvents(meta, raw.events);
    if (meta.bonds !== previousBonds) {
      const recent = { ...(run.recentBondGains ?? {}) };
      const levelUps: BondLevelUp[] = [...(run.bondLevelUps ?? [])];
      const seenSpecies = new Set<string>();
      for (const event of bondEvents) {
        const amount = Math.max(0, Math.floor(event.amount));
        if (amount <= 0) continue;
        recent[event.speciesId] = (recent[event.speciesId] ?? 0) + amount;
        if (!seenSpecies.has(event.speciesId)) {
          seenSpecies.add(event.speciesId);
          const from = beforeLevels.get(event.speciesId) ?? 0;
          const to = getBondLevel(meta.bonds?.[event.speciesId] ?? 0);
          for (let level = from + 1; level <= to; level += 1) {
            levelUps.push({ speciesId: event.speciesId, fromLevel: level - 1, toLevel: level });
          }
        }
      }
      run = { ...run, recentBondGains: recent, bondLevelUps: levelUps };
    }
  }
  if (!isGauntlet) meta = mergeCodexDiscoveries(meta, run);
  // Fold this action's events into the Climb report stats before finalizing.
  run = applyRunStats(run, raw.events);
  if (!isActiveRun(run) && !run.resultRecorded) {
    const fin = finalizeRun(run, meta);
    run = fin.run;
    meta = fin.meta;
  }
  return { run, meta };
}

export function useGame(): { state: GameState; actions: GameActions } {
  const [state, setState] = useState<GameState>(loadInitialState);
  const stateRef = useRef<GameState>(state);
  stateRef.current = state;

  /* ---- Persistence ---- */
  useEffect(() => {
    saveMeta(state.meta);
  }, [state.meta]);

  useEffect(() => {
    saveRuns(state.runs, state.activeRunId);
    const active = state.runs.find((run) => run.id === state.activeRunId);
    saveActiveRunId(active && isActiveRun(active) ? active.id : null);
  }, [state.runs, state.activeRunId]);

  useEffect(() => {
    const sfxMuted = state.meta.muted || state.meta.settings.volume <= 0;
    sfx.setMuted(sfxMuted);
    sfx.setVolume(state.meta.settings.volume);
    music.sync({
      enabled: state.meta.settings.musicEnabled !== false,
      volume: state.meta.settings.musicVolume ?? 0.45,
      // Music has its own toggle and volume; only the global mute silences it.
      muted: state.meta.muted,
    });
  }, [
    state.meta.muted,
    state.meta.settings.volume,
    state.meta.settings.musicEnabled,
    state.meta.settings.musicVolume,
  ]);

  /* ---- Rolling automatic backup while climbs are active (throttled in backups.ts) ---- */
  useEffect(() => {
    if (state.runs.length === 0) return;
    recordSaveBackup({
      meta: state.meta,
      runs: state.runs,
      activeRunId: state.activeRunId,
      reason: 'auto',
    });
  }, [state.meta, state.runs, state.activeRunId]);

  /**
   * Commit a run transition synchronously through stateRef so rapid touches
   * never read stale state. Finalizes finished runs into meta exactly once.
   */
  const commit = useCallback(
    (compute: (run: RunState, meta: MetaState) => GameResult): GameResult => {
      const prev = stateRef.current;
      if (!prev.run || !prev.activeRunId || prev.run.id !== prev.activeRunId) return EMPTY_RESULT;
      const raw = compute(prev.run, prev.meta);
      const { run, meta } = settleRunAction(prev.meta, raw);

      const runs = prev.runs.map((item) => (item.id === prev.activeRunId && run ? run : item));
      const next = buildState(meta, runs, prev.activeRunId);
      stateRef.current = next;
      setState(next);
      return { run, events: raw.events };
    },
    [],
  );

  const newRun = useCallback((starterId: string, options?: StartRunOptions, replaceRunId?: string) => {
    const prev = stateRef.current;
    let meta: MetaState = { ...prev.meta, lastStarterId: starterId };
    const resolvedOptions: StartRunOptions = { ...options, bondLevels: getBondLevelsSnapshot(prev.meta.bonds) };
    if (resolvedOptions.gauntlet) {
      // Gauntlet runs are separate short sessions: no Daily, Oath, challenge or assists.
      resolvedOptions.isDaily = false;
      resolvedOptions.dailyDate = undefined;
      resolvedOptions.dailyPractice = false;
      resolvedOptions.dailyArchive = false;
      resolvedOptions.challengeId = null;
      resolvedOptions.oath = 0;
      resolvedOptions.assists = undefined;
    } else if (options?.isDaily) {
      const dateKey = options.dailyDate ?? getUtcDateKey();
      resolvedOptions.dailyDate = dateKey;
      resolvedOptions.challengeId = null;
      resolvedOptions.loadout = 'classic';
      resolvedOptions.assists = undefined;
      if (options.dailyArchive) {
        // Archive runs are always unscored practice and never touch Daily attempts.
        resolvedOptions.dailyArchive = true;
        resolvedOptions.dailyPractice = true;
      } else {
        const attempts = prev.meta.dailyAttempts[dateKey] ?? 0;
        resolvedOptions.dailyPractice = attempts > 0 || Boolean(options.dailyPractice);
        meta = {
          ...meta,
          dailyAttempts: { ...prev.meta.dailyAttempts, [dateKey]: attempts + 1 },
        };
      }
    } else {
      resolvedOptions.dailyArchive = false;
    }
    const run = createRun(starterId, resolvedOptions);
    meta = { ...meta, lastStarterId: run.starterId };
    // Finished climbs are already recorded, so they never occupy a slot.
    const runs = prev.runs.filter(isActiveRun);

    if (runs.length < MAX_RUN_SLOTS) {
      runs.push(run);
    } else {
      recordSaveBackup({
        meta: prev.meta,
        runs: prev.runs,
        activeRunId: prev.activeRunId,
        reason: 'before-replace',
        force: true,
      });
      const targetId =
        (replaceRunId && runs.some((item) => item.id === replaceRunId) ? replaceRunId : null) ??
        (prev.activeRunId && runs.some((item) => item.id === prev.activeRunId) ? prev.activeRunId : null) ??
        runs[runs.length - 1].id;
      const index = runs.findIndex((item) => item.id === targetId);
      runs[index] = run;
    }

    const next = buildState(meta, runs, run.id);
    stateRef.current = next;
    setState(next);
  }, []);

  const selectRun = useCallback((runId: string) => {
    const prev = stateRef.current;
    if (!prev.runs.some((item) => item.id === runId)) return;
    const next = buildState(prev.meta, prev.runs, runId);
    stateRef.current = next;
    setState(next);
  }, []);

  const deleteRun = useCallback((runId: string) => {
    const prev = stateRef.current;
    if (!prev.runs.some((item) => item.id === runId)) return;
    recordSaveBackup({
      meta: prev.meta,
      runs: prev.runs,
      activeRunId: prev.activeRunId,
      reason: 'before-abandon',
      force: true,
    });
    const runs = prev.runs.filter((item) => item.id !== runId);
    const preferred =
      prev.activeRunId === runId
        ? runs.find(isActiveRun)?.id ?? runs[0]?.id ?? null
        : prev.activeRunId;
    const next = buildState(prev.meta, runs, preferred);
    stateRef.current = next;
    setState(next);
  }, []);

  const importSave = useCallback((raw: string): ImportSaveResult => {
    const result = parseImportedSave(raw);
    if (!result.ok) return { ok: false, error: result.error };
    const prev = stateRef.current;
    recordSaveBackup({
      meta: prev.meta,
      runs: prev.runs,
      activeRunId: prev.activeRunId,
      reason: 'before-import',
      force: true,
    });
    const meta = evaluateMilestones(result.meta, Date.now()).meta;
    const next = buildState(meta, result.runs, result.runs[0]?.id ?? null);
    stateRef.current = next;
    setState(next);
    return { ok: true };
  }, []);

  const restoreBackup = useCallback((backupId: string): RestoreBackupActionResult => {
    const restored = restoreSaveBackup(backupId);
    if (!restored.ok) return restored;
    const prev = stateRef.current;
    recordSaveBackup({
      meta: prev.meta,
      runs: prev.runs,
      activeRunId: prev.activeRunId,
      reason: 'before-restore',
      force: true,
    });
    const preferred =
      restored.activeRunId && restored.runs.some((run) => run.id === restored.activeRunId)
        ? restored.activeRunId
        : restored.runs[0]?.id ?? null;
    const meta = evaluateMilestones(restored.meta, Date.now()).meta;
    const next = buildState(meta, restored.runs, preferred);
    stateRef.current = next;
    setState(next);
    return { ok: true };
  }, []);

  const abandonRun = useCallback(() => {
    const prev = stateRef.current;
    if (!prev.activeRunId) {
      const next = buildState(prev.meta, prev.runs, null);
      stateRef.current = next;
      setState(next);
      return;
    }
    deleteRun(prev.activeRunId);
  }, [deleteRun]);

  const toggleMute = useCallback(() => {
    const prev = stateRef.current;
    const muted = !prev.meta.muted;
    sfx.setMuted(muted);
    const next = buildState({ ...prev.meta, muted }, prev.runs, prev.activeRunId);
    stateRef.current = next;
    setState(next);
  }, []);

  const updateSettings = useCallback((partial: Partial<GameSettings>) => {
    const prev = stateRef.current;
    const settings: GameSettings = { ...prev.meta.settings, ...partial };
    if (typeof partial.volume === 'number' && Number.isFinite(partial.volume)) {
      settings.volume = Math.max(0, Math.min(1, partial.volume));
      sfx.setVolume(settings.volume);
    }
    const muted = settings.volume <= 0 ? true : partial.volume !== undefined ? false : prev.meta.muted;
    if (muted !== prev.meta.muted) sfx.setMuted(muted);
    const next = buildState({ ...prev.meta, settings, muted }, prev.runs, prev.activeRunId);
    stateRef.current = next;
    setState(next);
  }, []);

  const setTutorialDone = useCallback((done: boolean) => {
    const prev = stateRef.current;
    if (prev.meta.tutorialDone === done) return;
    const next = buildState({ ...prev.meta, tutorialDone: done }, prev.runs, prev.activeRunId);
    stateRef.current = next;
    setState(next);
  }, []);

  const markTipSeen = useCallback((tipId: string) => {
    const prev = stateRef.current;
    if (!getTip(tipId)) return;
    const seen = prev.meta.seenTips ?? [];
    if (seen.includes(tipId)) return;
    const next = buildState({ ...prev.meta, seenTips: [...seen, tipId] }, prev.runs, prev.activeRunId);
    stateRef.current = next;
    setState(next);
  }, []);

  const setTitle = useCallback((milestoneId: string | null) => {
    const prev = stateRef.current;
    let meta: MetaState;
    if (milestoneId) {
      const def = getMilestoneDef(milestoneId);
      if (!def || prev.meta.milestones?.[milestoneId] === undefined) return;
      meta = { ...prev.meta, equippedMilestone: milestoneId };
    } else {
      meta = { ...prev.meta };
      delete meta.equippedMilestone;
    }
    const next = buildState(meta, prev.runs, prev.activeRunId);
    stateRef.current = next;
    setState(next);
  }, []);

  const unlockAudio = useCallback(() => {
    void sfx.unlock();
  }, []);

  const actions: GameActions = {
    newRun,
    selectRun,
    deleteRun,
    importSave,
    abandonRun,
    toggleMute,
    updateSettings,
    setTutorialDone,
    markTipSeen,
    setTitle,
    restoreBackup,
    unlockAudio,
    selectNode: (nodeId) => commit((run) => selectNode(run, nodeId)),
    playCard: (handIndex) => commit((run) => playCardAction(run, handIndex)),
    switchActive: (targetUid) => commit((run) => switchActiveAction(run, targetUid)),
    setTarget: (enemyIndex) => commit((run) => setTargetAction(run, enemyIndex)),
    catchMonster: () => commit((run) => catchAction(run)),
    endTurn: () => commit((run) => endTurnAction(run)),
    resolveEnemyTurn: () => commit((run) => resolveEnemyTurnAction(run)),
    continueFromVictory: () => commit((run) => continueFromVictory(run)),
    chooseReward: (cardId) => commit((run) => chooseRewardCard(run, cardId)),
    chooseRewardRelic: (relicId) => commit((run) => chooseRewardRelic(run, relicId)),
    leaveReward: () => commit((run) => leaveReward(run)),
    acceptPact: (pactId) => commit((run) => acceptPact(run, pactId)),
    declinePacts: () => commit((run) => declinePacts(run)),
    restHeal: () => commit((run) => restHeal(run)),
    restUpgrade: (cardUid, upgradePath) => commit((run) => restUpgrade(run, cardUid, upgradePath)),
    chooseEventOption: (optionId) => commit((run) => chooseEventOption(run, optionId)),
    leaveEvent: () => commit((run) => leaveEvent(run)),
    buyRelic: (relicId) => commit((run) => buyRelic(run, relicId)),
    buyCard: (cardId) => commit((run) => buyCard(run, cardId)),
    shopRemoveCard: (cardUid) => commit((run) => shopRemoveCard(run, cardUid)),
    forgeRelic: (recipeId) => commit((run) => forgeRelic(run, recipeId)),
    leaveShop: () => commit((run) => leaveShop(run)),
    resolveLandmark: (optionId, cardUid) => commit((run) => resolveLandmarkAction(run, optionId, cardUid)),
    leaveLandmark: () => commit((run) => leaveLandmark(run)),
    resolveSummitStop: (boonId) => commit((run) => resolveSummitStopAction(run, boonId)),
    leaveSummitStop: () => commit((run) => leaveSummitStop(run)),
    chooseSummitBoon: (boonId) => commit((run) => chooseSummitBoonAction(run, boonId)),
    continueSummit: () => commit((run) => continueSummit(run)),
  };

  return { state, actions };
}
