import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from '../audio/sound';
import {
  clearRun,
  loadMeta,
  loadRun,
  parseImportedSave,
  saveMeta,
  saveRun,
} from './save';
import {
  buyCard,
  buyRelic,
  catchAction,
  chooseEventOption,
  chooseRewardCard,
  continueSummit,
  createRun,
  endTurnAction,
  finalizeRun,
  leaveEvent,
  leaveReward,
  leaveShop,
  mergeDiscoveries,
  playCardAction,
  resolveEnemyTurnAction,
  restHeal,
  restUpgrade,
  selectNode,
  shopRemoveCard,
  switchActiveAction,
} from './run';
import type { CombatEvent, MetaState, RunState, StartRunOptions } from './types';

export interface GameState {
  meta: MetaState;
  run: RunState | null;
}

export interface GameResult {
  run: RunState | null;
  events: CombatEvent[];
}

export type ImportSaveResult = { ok: true } | { ok: false; error: string };

export interface GameActions {
  newRun: (starterId: string, options?: StartRunOptions) => void;
  importSave: (raw: string) => ImportSaveResult;
  abandonRun: () => void;
  toggleMute: () => void;
  unlockAudio: () => void;
  selectNode: (nodeId: string) => GameResult;
  playCard: (handIndex: number) => GameResult;
  switchActive: (targetUid: string) => GameResult;
  catchMonster: () => GameResult;
  endTurn: () => GameResult;
  resolveEnemyTurn: () => GameResult;
  chooseReward: (cardId: string | null) => GameResult;
  leaveReward: () => GameResult;
  restHeal: () => GameResult;
  restUpgrade: (cardUid: string) => GameResult;
  chooseEventOption: (optionId: string) => GameResult;
  leaveEvent: () => GameResult;
  buyRelic: (relicId: string) => GameResult;
  buyCard: (cardId: string) => GameResult;
  shopRemoveCard: (cardUid: string) => GameResult;
  leaveShop: () => GameResult;
  continueSummit: () => GameResult;
}

const EMPTY_RESULT: GameResult = { run: null, events: [] };

function loadInitialState(): GameState {
  const meta = loadMeta();
  const savedRun = loadRun();
  let run = savedRun;
  let nextMeta = meta;
  if (run && (run.phase === 'won' || run.phase === 'lost') && !run.resultRecorded) {
    const fin = finalizeRun(run, nextMeta);
    run = fin.run;
    nextMeta = fin.meta;
  }
  return { meta: nextMeta, run };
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
    if (!state.run) {
      clearRun();
      return;
    }
    if (state.run.phase === 'won' || state.run.phase === 'lost') {
      // Finished runs are recorded in meta; the active-run save is cleared.
      clearRun();
    } else {
      saveRun(state.run);
    }
  }, [state.run]);

  useEffect(() => {
    sfx.setMuted(state.meta.muted);
  }, [state.meta.muted]);

  /**
   * Commit a run transition synchronously through stateRef so rapid touches
   * never read stale state. Finalizes finished runs into meta exactly once.
   */
  const commit = useCallback(
    (compute: (run: RunState, meta: MetaState) => GameResult): GameResult => {
      const prev = stateRef.current;
      if (!prev.run) return EMPTY_RESULT;
      const raw = compute(prev.run, prev.meta);
      let run = raw.run;
      let meta = prev.meta;

      if (run && (run.phase === 'won' || run.phase === 'lost') && !run.resultRecorded) {
        const fin = finalizeRun(run, meta);
        run = fin.run;
        meta = fin.meta;
      } else if (run) {
        // Keep Field Guide discoveries live during the run.
        meta = mergeDiscoveries(meta, run);
      }

      const next: GameState = { meta, run };
      stateRef.current = next;
      setState(next);
      return { run, events: raw.events };
    },
    [],
  );

  const newRun = useCallback((starterId: string, options?: StartRunOptions) => {
    const prev = stateRef.current;
    const meta: MetaState = { ...prev.meta, lastStarterId: starterId };
    const run = createRun(starterId, options);
    const next: GameState = { meta, run };
    stateRef.current = next;
    setState(next);
  }, []);

  const importSave = useCallback((raw: string): ImportSaveResult => {
    const result = parseImportedSave(raw);
    if (!result.ok) return { ok: false, error: result.error };
    const next: GameState = { meta: result.meta, run: result.run };
    stateRef.current = next;
    setState(next);
    return { ok: true };
  }, []);

  const abandonRun = useCallback(() => {
    const prev = stateRef.current;
    const next: GameState = { meta: prev.meta, run: null };
    stateRef.current = next;
    setState(next);
  }, []);

  const toggleMute = useCallback(() => {
    const prev = stateRef.current;
    const muted = !prev.meta.muted;
    sfx.setMuted(muted);
    const next: GameState = { meta: { ...prev.meta, muted }, run: prev.run };
    stateRef.current = next;
    setState(next);
  }, []);

  const unlockAudio = useCallback(() => {
    void sfx.unlock();
  }, []);

  const actions: GameActions = {
    newRun,
    importSave,
    abandonRun,
    toggleMute,
    unlockAudio,
    selectNode: (nodeId) => commit((run) => selectNode(run, nodeId)),
    playCard: (handIndex) => commit((run) => playCardAction(run, handIndex)),
    switchActive: (targetUid) => commit((run) => switchActiveAction(run, targetUid)),
    catchMonster: () => commit((run) => catchAction(run)),
    endTurn: () => commit((run) => endTurnAction(run)),
    resolveEnemyTurn: () => commit((run) => resolveEnemyTurnAction(run)),
    chooseReward: (cardId) => commit((run) => chooseRewardCard(run, cardId)),
    leaveReward: () => commit((run) => leaveReward(run)),
    restHeal: () => commit((run) => restHeal(run)),
    restUpgrade: (cardUid) => commit((run) => restUpgrade(run, cardUid)),
    chooseEventOption: (optionId) => commit((run) => chooseEventOption(run, optionId)),
    leaveEvent: () => commit((run) => leaveEvent(run)),
    buyRelic: (relicId) => commit((run) => buyRelic(run, relicId)),
    buyCard: (cardId) => commit((run) => buyCard(run, cardId)),
    shopRemoveCard: (cardUid) => commit((run) => shopRemoveCard(run, cardUid)),
    leaveShop: () => commit((run) => leaveShop(run)),
    continueSummit: () => commit((run) => continueSummit(run)),
  };

  return { state, actions };
}
