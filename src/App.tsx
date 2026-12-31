import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Crown,
  DatabaseBackup,
  PawPrint,
  Play,
  Settings,
  Sparkles,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { sfx } from './audio/sound';
import { music, selectMusicScene } from './audio/music';
import { useGame } from './game/useGame';
import { FirstTimeTip } from './components/FirstTimeTip';
import { InlineLoading, OverlayLoading, ScreenLoading } from './components/LazyFallback';
import { Modal } from './components/Modal';
import { TitleScreen } from './components/TitleScreen';
import { UpdateToast } from './components/UpdateToast';
import './styles/shell-extras.css';
import './styles/gauntlet.css';

/* Non-initial screens and dialogs load on demand so the title screen stays light. */
const BattleScreen = lazy(() => import('./components/BattleScreen').then((m) => ({ default: m.BattleScreen })));
const BagModal = lazy(() => import('./components/BagModal').then((m) => ({ default: m.BagModal })));
const BackupModal = lazy(() => import('./components/BackupModal').then((m) => ({ default: m.BackupModal })));
const DeckModal = lazy(() => import('./components/DeckModal').then((m) => ({ default: m.DeckModal })));
const EventScreen = lazy(() => import('./components/EventScreen').then((m) => ({ default: m.EventScreen })));
const FieldGuideModal = lazy(() => import('./components/FieldGuideModal').then((m) => ({ default: m.FieldGuideModal })));
const HelpContent = lazy(() => import('./components/HelpContent').then((m) => ({ default: m.HelpContent })));
const MapScreen = lazy(() => import('./components/MapScreen').then((m) => ({ default: m.MapScreen })));
const RestScreen = lazy(() => import('./components/RestScreen').then((m) => ({ default: m.RestScreen })));
const ResultScreen = lazy(() => import('./components/ResultScreen').then((m) => ({ default: m.ResultScreen })));
const RewardScreen = lazy(() => import('./components/RewardScreen').then((m) => ({ default: m.RewardScreen })));
const InstallHelp = lazy(() => import('./components/InstallHelp').then((m) => ({ default: m.InstallHelp })));
const SettingsModal = lazy(() => import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal })));
const ShopScreen = lazy(() => import('./components/ShopScreen').then((m) => ({ default: m.ShopScreen })));
const TutorialCoach = lazy(() => import('./components/TutorialCoach').then((m) => ({ default: m.TutorialCoach })));
const LandmarkScreen = lazy(() => import('./components/LandmarkScreen').then((m) => ({ default: m.LandmarkScreen })));
const SummitStopScreen = lazy(() => import('./components/SummitStopScreen').then((m) => ({ default: m.SummitStopScreen })));
const VictoryScreen = lazy(() => import('./components/VictoryScreen').then((m) => ({ default: m.VictoryScreen })));

import { formatSeed } from './game/seed';
import {
  canPromptInstall,
  promptInstall,
  requestPersistentStorage,
  storageAvailable,
  subscribeToInstall,
  subscribeToTabConflict,
  subscribeToUpdate,
  isUpdateReady,
  reloadForUpdate,
} from './pwa';
import { getActiveOathRules, oathLabel } from './game/oath';
import { getGauntletCleared } from './game/gauntlet';
import { getChallenge } from './game/challenges';
import { getStarterLoadout } from './game/loadouts';
import { getDailyRule } from './game/daily';
import { describeActiveAssists, isAssistedRun } from './game/assists';
import { getRequestDef, getRequestOwnerName, getRequestProgressText } from './game/requests';
import { getActiveStoryLeads } from './game/stories';
import { describeActivePacts, getPactDef } from './game/pacts';
import { getRunSummitModifier } from './game/summitModifiers';
import { getContextTipIds, getTip } from './game/tips';
import { MONSTERS } from './data/monsters';
import type { StartRunOptions } from './game/types';
import { MAX_RUN_SLOTS } from './game/types';

type View = 'title' | 'game';

interface PendingReplay {
  starterId: string;
  options?: StartRunOptions;
  replaceRunId?: string;
}

export default function App() {
  const { state, actions } = useGame();
  const { meta, runs, run } = state;
  const [view, setView] = useState<View>(() => (run ? 'game' : 'title'));

  const [helpOpen, setHelpOpen] = useState(false);
  const [deckOpen, setDeckOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [fieldGuideOpen, setFieldGuideOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [pendingReplay, setPendingReplay] = useState<PendingReplay | null>(null);
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const [tabConflict, setTabConflict] = useState(false);
  const [tabNoticeDismissed, setTabNoticeDismissed] = useState(false);
  const [storageOk] = useState(() => storageAvailable());
  const [dismissedTipKey, setDismissedTipKey] = useState<string | null>(null);
  const persistedRequested = useRef(false);
  const updateReady = useSyncExternalStore(subscribeToUpdate, isUpdateReady);
  const installAvailable = useSyncExternalStore(subscribeToInstall, canPromptInstall);

  /* Warn when Wildkin is open in another tab, since both tabs share one save. */
  useEffect(() => {
    return subscribeToTabConflict((conflict) => {
      setTabConflict(conflict);
      if (!conflict) setTabNoticeDismissed(false);
    });
  }, []);

  /* Ask for persistent storage after the first user action that touches a save. */
  const ensurePersistentStorage = useCallback(() => {
    if (persistedRequested.current) return;
    persistedRequested.current = true;
    void requestPersistentStorage();
  }, []);

  const openSettings = useCallback(() => {
    sfx.play('click');
    setMenuOpen(false);
    setSettingsOpen(true);
  }, []);

  const handleInstall = useCallback(() => {
    sfx.play('click');
    if (installAvailable) {
      void promptInstall().then((outcome) => {
        if (outcome === 'unavailable') setInstallOpen(true);
      });
      return;
    }
    setInstallOpen(true);
  }, [installAvailable]);

  const startTutorialReplay = useCallback(() => {
    setSettingsOpen(false);
    setMenuOpen(false);
    setTutorialOpen(true);
  }, []);

  const finishTutorial = useCallback(() => {
    setTutorialOpen(false);
    actions.setTutorialDone(true);
  }, [actions]);

  /* Unlock Web Audio on the first user gesture (browser autoplay policy). */
  useEffect(() => {
    const unlock = () => {
      void sfx.unlock();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  /* Adaptive score follows the current screen and scene. */
  const musicHasRun = Boolean(run);
  const musicPhase = run?.phase ?? null;
  const musicBattleKind = run?.battle?.kind ?? null;
  useEffect(() => {
    music.setScene(
      selectMusicScene({
        view,
        hasRun: musicHasRun,
        phase: musicPhase,
        battleKind: musicBattleKind,
      }),
    );
  }, [view, musicHasRun, musicPhase, musicBattleKind]);

  useEffect(() => () => music.stop(), []);

  /* If the run disappears, always fall back to the title screen. */
  useEffect(() => {
    if (!run && view === 'game') setView('title');
  }, [run, view]);

  /* Close run-only dialogs when the run ends or is cleared. */
  useEffect(() => {
    if (!run) {
      setDeckOpen(false);
      setBagOpen(false);
      setMenuOpen(false);
      setConfirmAbandon(false);
    }
  }, [run]);

  const openDeck = useCallback(() => {
    sfx.play('click');
    setDeckOpen(true);
  }, []);
  const openBag = useCallback(() => {
    sfx.play('click');
    setBagOpen(true);
  }, []);
  const openMenu = useCallback(() => {
    sfx.play('click');
    setMenuOpen(true);
  }, []);
  const openHelp = useCallback(() => {
    sfx.play('click');
    setMenuOpen(false);
    setHelpOpen(true);
  }, []);
  const openFieldGuide = useCallback(() => {
    sfx.play('click');
    setFieldGuideOpen(true);
  }, []);
  const openBackup = useCallback(() => {
    sfx.play('click');
    setMenuOpen(false);
    setBackupOpen(true);
  }, []);

  const handleStart = (starterId: string, options?: StartRunOptions, replaceRunId?: string) => {
    ensurePersistentStorage();
    actions.newRun(starterId, options, replaceRunId);
    setView('game');
  };

  const handleContinue = (runId: string) => {
    sfx.play('click');
    ensurePersistentStorage();
    actions.selectRun(runId);
    setView('game');
  };

  const handleExitToTitle = () => {
    sfx.play('click');
    setMenuOpen(false);
    setView('title');
  };

  const handleAskAbandon = () => {
    sfx.play('click');
    setMenuOpen(false);
    setConfirmAbandon(true);
  };

  const handleConfirmAbandon = () => {
    sfx.play('click');
    setConfirmAbandon(false);
    actions.abandonRun();
    setView('title');
  };

  const handleTitleFromResult = () => {
    actions.abandonRun();
    setView('title');
  };

  const handleNewRunFromResult = (starterId: string, options?: StartRunOptions) => {
    ensurePersistentStorage();
    actions.newRun(starterId, options);
    setView('game');
  };

  const activeRuns = runs.filter((item) => item.phase !== 'won' && item.phase !== 'lost');
  const activeRun = run && run.phase !== 'won' && run.phase !== 'lost' ? run : null;
  const activeRequest = activeRun?.requests?.active ?? null;
  const activeRequestDef = activeRequest ? getRequestDef(activeRequest.defId) : null;
  const modalOpen =
    helpOpen ||
    deckOpen ||
    bagOpen ||
    menuOpen ||
    confirmAbandon ||
    fieldGuideOpen ||
    backupOpen ||
    settingsOpen ||
    installOpen ||
    pendingReplay !== null;

  const handleReplayFromGuide = (starterId: string, options?: StartRunOptions) => {
    setFieldGuideOpen(false);
    ensurePersistentStorage();
    if (activeRuns.length >= MAX_RUN_SLOTS) {
      setPendingReplay({ starterId, options, replaceRunId: activeRun?.id ?? activeRuns[0].id });
      return;
    }
    actions.newRun(starterId, options);
    setView('game');
  };

  const handleConfirmReplay = () => {
    if (!pendingReplay) return;
    sfx.play('click');
    ensurePersistentStorage();
    const next = pendingReplay;
    setPendingReplay(null);
    actions.newRun(next.starterId, next.options, next.replaceRunId);
    setView('game');
  };

  const pendingReplayTarget = pendingReplay
    ? runs.find((item) => item.id === pendingReplay.replaceRunId) ?? activeRun ?? activeRuns[0] ?? null
    : null;
  const pendingReplayChallenge = getChallenge(pendingReplay?.options?.challengeId);
  const pendingReplayLoadout =
    pendingReplay?.options?.loadout === 'alternate'
      ? getStarterLoadout(pendingReplay.starterId, 'alternate')
      : null;
  const pendingReplayAssists = pendingReplay?.options?.assists;
  const pendingReplayAssisted = Boolean(pendingReplayAssists?.extraHp || pendingReplayAssists?.softerEnemies);

  const handleSummitFromResult = () => {
    actions.continueSummit();
  };

  const handleUpdateNow = () => {
    sfx.play('click');
    reloadForUpdate();
  };

  const handleDismissUpdate = () => {
    sfx.play('click');
    setUpdateDismissed(true);
  };

  const tutorialVisible = (tutorialOpen || (Boolean(activeRun) && !meta.tutorialDone)) && !modalOpen;
  const tutorialInitialStep = !tutorialOpen && activeRun?.phase === 'battle' ? 1 : 0;

  /* ---- One contextual first-time tip at a time ---- */
  const contextTipIds = view === 'game' && run ? getContextTipIds(run) : [];
  const tipOfferKey = run
    ? `${run.id}:${run.phase}:${run.currentNodeId ?? ''}:${run.requests?.active?.defId ?? ''}:${contextTipIds.join(',')}`
    : '';
  const seenTips = meta.seenTips ?? [];
  const nextTipId = contextTipIds.find((tipId) => !seenTips.includes(tipId)) ?? null;
  const currentTip =
    nextTipId &&
    meta.settings.tipsEnabled !== false &&
    meta.tutorialDone &&
    !tutorialOpen &&
    !tutorialVisible &&
    !modalOpen &&
    dismissedTipKey !== tipOfferKey
      ? getTip(nextTipId)
      : null;

  const dismissCurrentTip = (disableAll: boolean) => {
    if (!currentTip) return;
    sfx.play('click');
    if (disableAll) actions.updateSettings({ tipsEnabled: false });
    actions.markTipSeen(currentTip.id);
    setDismissedTipKey(tipOfferKey);
  };

  let content: React.ReactNode;
  if (view === 'title' || !run) {
    content = (
      <TitleScreen
        meta={meta}
        savedRuns={activeRuns}
        activeRunId={activeRun?.id ?? null}
        onContinue={handleContinue}
        onStart={handleStart}
        onDeleteRun={actions.deleteRun}
        muted={meta.muted}
        onMute={actions.toggleMute}
        onHelp={openHelp}
        onFieldGuide={openFieldGuide}
        onBackup={openBackup}
        settings={meta.settings}
        onSettings={openSettings}
        onInstall={handleInstall}
        onReplayTutorial={startTutorialReplay}
      />
    );
  } else {
    switch (run.phase) {
      case 'map':
        content = (
          <MapScreen
            run={run}
            actions={actions}
            muted={meta.muted}
            onMute={actions.toggleMute}
            onDeck={openDeck}
            onBag={openBag}
            onMenu={openMenu}
          />
        );
        break;
      case 'battle':
        content = (
          <BattleScreen
            run={run}
            actions={actions}
            muted={meta.muted}
            onMute={actions.toggleMute}
            onDeck={openDeck}
            onBag={openBag}
            onMenu={openMenu}
            settings={meta.settings}
            modalOpen={modalOpen}
          />
        );
        break;
      case 'victory':
        content = (
          <VictoryScreen
            run={run}
            actions={actions}
            muted={meta.muted}
            onMute={actions.toggleMute}
            onDeck={openDeck}
            onBag={openBag}
            onMenu={openMenu}
          />
        );
        break;
      case 'reward':
        content = (
          <RewardScreen
            run={run}
            meta={meta}
            actions={actions}
            muted={meta.muted}
            onMute={actions.toggleMute}
            onDeck={openDeck}
            onBag={openBag}
            onMenu={openMenu}
            settings={meta.settings}
          />
        );
        break;
      case 'rest':
        content = (
          <RestScreen
            run={run}
            actions={actions}
            muted={meta.muted}
            onMute={actions.toggleMute}
            onDeck={openDeck}
            onBag={openBag}
            onMenu={openMenu}
            settings={meta.settings}
          />
        );
        break;
      case 'shop':
        content = (
          <ShopScreen
            run={run}
            actions={actions}
            muted={meta.muted}
            onMute={actions.toggleMute}
            onDeck={openDeck}
            onBag={openBag}
            onMenu={openMenu}
            settings={meta.settings}
          />
        );
        break;
      case 'event':
        content = (
          <EventScreen
            run={run}
            actions={actions}
            muted={meta.muted}
            onMute={actions.toggleMute}
            onDeck={openDeck}
            onBag={openBag}
            onMenu={openMenu}
            settings={meta.settings}
          />
        );
        break;
      case 'landmark':
        content = (
          <LandmarkScreen
            run={run}
            actions={actions}
            muted={meta.muted}
            onMute={actions.toggleMute}
            onDeck={openDeck}
            onBag={openBag}
            onMenu={openMenu}
          />
        );
        break;
      case 'summit_stop':
        content = (
          <SummitStopScreen
            run={run}
            actions={actions}
            muted={meta.muted}
            onMute={actions.toggleMute}
            onDeck={openDeck}
            onBag={openBag}
            onMenu={openMenu}
          />
        );
        break;
      case 'won':
      case 'lost':
        content = (
          <ResultScreen
            run={run}
            meta={meta}
            onTitle={handleTitleFromResult}
            onNewRun={handleNewRunFromResult}
            onSummit={handleSummitFromResult}
            onChooseBoon={actions.chooseSummitBoon}
          />
        );
        break;
      default:
        content = null;
    }
  }

  return (
    <div
      className={`app ${meta.settings.largeText ? 'game-large-text' : ''} ${meta.settings.reducedMotion ? 'game-reduced-motion' : ''} ${meta.settings.highContrast ? 'game-high-contrast' : ''}`.trim()}
    >
      {!storageOk || (tabConflict && !tabNoticeDismissed) ? (
        <div className="shell-alerts">
          {!storageOk ? (
            <div className="shell-alert shell-alert--danger" role="alert">
              <AlertTriangle size={16} aria-hidden="true" />
              <span>
                <strong>Saving is unavailable in this browser.</strong> Progress will be lost when you close this tab. Turn off
                private browsing or allow site storage to save your climbs.
              </span>
            </div>
          ) : null}
          {tabConflict && !tabNoticeDismissed ? (
            <div className="shell-alert shell-alert--warn" role="alert">
              <AlertTriangle size={16} aria-hidden="true" />
              <span>
                <strong>Wildkin is open in another tab.</strong> Progress from this tab may overwrite the other tab&apos;s
                save. Use one tab at a time.
              </span>
              <button
                type="button"
                className="shell-alert__close"
                onClick={() => setTabNoticeDismissed(true)}
                aria-label="Dismiss two-tab warning"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
      <Suspense fallback={<ScreenLoading />}>{content}</Suspense>

      {currentTip ? (
        <FirstTimeTip
          tip={currentTip}
          onGotIt={() => dismissCurrentTip(false)}
          onDisable={() => dismissCurrentTip(true)}
        />
      ) : null}

      {run && deckOpen ? (
        <Suspense fallback={<OverlayLoading label="Loading deck…" />}>
          <DeckModal run={run} onClose={() => setDeckOpen(false)} />
        </Suspense>
      ) : null}
      {run && bagOpen ? (
        <Suspense fallback={<OverlayLoading label="Loading pack…" />}>
          <BagModal run={run} onClose={() => setBagOpen(false)} />
        </Suspense>
      ) : null}

      {helpOpen ? (
        <Modal title="How to play" onClose={() => setHelpOpen(false)} className="modal-panel--help">
          <Suspense fallback={<InlineLoading label="Loading help…" />}>
            <HelpContent />
          </Suspense>
        </Modal>
      ) : null}

      {fieldGuideOpen ? (
        <Suspense fallback={<OverlayLoading label="Loading Field Guide…" />}>
          <FieldGuideModal
            meta={meta}
            runs={runs}
            onClose={() => setFieldGuideOpen(false)}
            onReplay={handleReplayFromGuide}
            onSetTitle={actions.setTitle}
          />
        </Suspense>
      ) : null}
      {backupOpen ? (
        <Suspense fallback={<OverlayLoading label="Loading backup…" />}>
          <BackupModal
            meta={meta}
            runs={activeRuns}
            onClose={() => setBackupOpen(false)}
            onImport={actions.importSave}
            onRestoreBackup={actions.restoreBackup}
          />
        </Suspense>
      ) : null}

      {run && menuOpen && activeRun ? (
        <Modal title="Menu" onClose={() => setMenuOpen(false)} narrow>
          <div className="menu-run">
            <span className="label" style={{ color: 'rgba(245,234,208,.55)' }}>
              Current run
            </span>
            <p>
              Your climb saves after every action. You can keep up to <strong>{MAX_RUN_SLOTS} climbs</strong> and switch
              between them on the title screen.
            </p>
          </div>
          {activeRun.gauntlet ? (
            <div className="menu-rules menu-rules--gauntlet" aria-label="Warden Gauntlet active">
              <p className="menu-rules__title">
                <Crown size={14} aria-hidden="true" /> Warden Gauntlet · Round {activeRun.gauntlet.round} of{' '}
                {activeRun.gauntlet.totalRounds}
              </p>
              <p className="menu-rules__line">
                Defeat all three Grove Wardens in a row. Living party members heal between rounds. No Oath, challenge,
                assists or Daily rules apply.
              </p>
              <p className="menu-rules__line">
                Wardens:{' '}
                {activeRun.gauntlet.order
                  .map((id, index) => `${index < getGauntletCleared(activeRun) ? '✓ ' : ''}${MONSTERS[id]?.name ?? id}`)
                  .join(' → ')}
              </p>
            </div>
          ) : null}
          {activeRun.oath > 0 ? (
            <div className="menu-rules" aria-label="Active Oath rules">
              <p className="menu-rules__title">
                <Crown size={14} aria-hidden="true" /> {oathLabel(activeRun.oath)} active
              </p>
              <ul>
                {getActiveOathRules(activeRun.oath).map((rule) => (
                  <li key={rule.rank}>
                    <strong>{rule.name}</strong> — {rule.description}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {activeRun.isDaily ? (
            <div
              className="menu-rules menu-rules--daily"
              aria-label={activeRun.dailyArchive ? 'Daily archive active' : 'Daily Spire active'}
            >
              <p className="menu-rules__title">
                <CalendarDays size={14} aria-hidden="true" />{' '}
                {activeRun.dailyArchive ? 'Daily archive' : 'Daily Spire active'}
                {activeRun.dailyPractice ? ' · Practice' : ''}
              </p>
              <p className="menu-rules__line">
                {activeRun.dailyArchive ? 'Archive replay' : 'Shared seed'} <strong>{formatSeed(activeRun.seed)}</strong>
                {activeRun.dailyDate ? (
                  <>
                    {' '}
                    for <strong>{activeRun.dailyDate}</strong> (UTC)
                  </>
                ) : null}
                {activeRun.dailyArchive
                  ? '. Unscored practice from the Daily archive.'
                  : '. Every player climbs the same Spire today.'}
              </p>
              {getDailyRule(activeRun.dailyRuleId) ? (
                <p className="menu-rules__line">
                  {activeRun.dailyArchive ? 'Rule' : 'Today’s rule'}:{' '}
                  <strong>{getDailyRule(activeRun.dailyRuleId)?.name}</strong> — {getDailyRule(activeRun.dailyRuleId)?.description}
                </p>
              ) : null}
              {activeRun.dailyArchive ? (
                <p className="menu-rules__line">
                  Daily archive practice — streaks, records, milestones and attempts do not change.
                </p>
              ) : activeRun.dailyPractice ? (
                <p className="menu-rules__line">Practice run — today&apos;s first try was scored and records do not change.</p>
              ) : null}
            </div>
          ) : null}
          {getRunSummitModifier(activeRun) ? (
            <div className="menu-rules menu-rules--summit" aria-label="Summit twist active">
              <p className="menu-rules__title">
                <Sparkles size={14} aria-hidden="true" /> Summit twist · {getRunSummitModifier(activeRun)?.name}
              </p>
              <p className="menu-rules__line">{getRunSummitModifier(activeRun)?.description}</p>
            </div>
          ) : null}
          {getChallenge(activeRun.challengeId) ? (
            <div className="menu-rules menu-rules--challenge" aria-label="Challenge active">
              <p className="menu-rules__title">
                <Trophy size={14} aria-hidden="true" /> Challenge · {getChallenge(activeRun.challengeId)?.name}
              </p>
              <p className="menu-rules__line">
                {getChallenge(activeRun.challengeId)?.description}{' '}
                <strong>{getChallenge(activeRun.challengeId)?.bonusLabel}</strong>
              </p>
            </div>
          ) : null}
          {isAssistedRun(activeRun) ? (
            <div className="menu-rules menu-rules--assist" aria-label="Assist mode active">
              <p className="menu-rules__title">
                <Sparkles size={14} aria-hidden="true" /> Assisted · Unscored
              </p>
              <p className="menu-rules__line">
                Active helps: <strong>{describeActiveAssists(activeRun.assists).join(', ')}</strong>.
              </p>
              <p className="menu-rules__line">
                Best scores, records, unlocks and milestones do not change on an assisted climb.
              </p>
            </div>
          ) : null}
          {(activeRun.pacts ?? []).length > 0 ? (
            <div className="menu-rules menu-rules--pacts" aria-label="Active Spire Pacts">
              <p className="menu-rules__title">
                <Sparkles size={14} aria-hidden="true" /> Spire Pacts · {describeActivePacts(activeRun).length} active
              </p>
              <ul>
                {(activeRun.pacts ?? []).map((pactId) => {
                  const pact = getPactDef(pactId);
                  if (!pact) return null;
                  return (
                    <li key={pactId}>
                      <strong>{pact.name}</strong> — {pact.burdenLabel}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
          {getActiveStoryLeads(activeRun).length > 0 ? (
            <div className="menu-rules menu-rules--leads" aria-label="Active story leads">
              <p className="menu-rules__title">
                <BookOpen size={14} aria-hidden="true" /> Story leads
              </p>
              <ul>
                {getActiveStoryLeads(activeRun).map((lead) => (
                  <li key={lead.chainId}>
                    <strong>{lead.chainTitle}</strong> · Step {lead.nextStep} of {lead.totalSteps} — {lead.leadHint}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {activeRequest && activeRequestDef ? (
            <div className="menu-rules menu-rules--request" aria-label="Wildkin request">
              <p className="menu-rules__title">
                <PawPrint size={14} aria-hidden="true" /> Wildkin request · {getRequestOwnerName(activeRequestDef)}
                <span style={{ marginLeft: 'auto' }}>{getRequestProgressText(activeRequest)}</span>
              </p>
              <p className="menu-rules__line">
                <strong>{activeRequestDef.title}</strong> — {activeRequestDef.description}
              </p>
              <p className="menu-rules__line">
                Win the battle to claim: <strong>{activeRequestDef.rewardLabel}</strong>.
              </p>
            </div>
          ) : null}
          <div className="menu-list">
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                sfx.play('click');
                setMenuOpen(false);
              }}
            >
              <span className="menu-item__icon">
                <Play size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>{activeRun.gauntlet ? 'Resume gauntlet' : 'Resume climb'}</strong>
                <small>
                  Back to{' '}
                  {run.phase === 'battle'
                    ? 'the battle'
                    : run.phase === 'victory'
                      ? 'your victory'
                      : run.phase === 'landmark'
                        ? 'the landmark'
                        : run.phase === 'summit_stop'
                          ? 'the Warden’s Cache'
                          : `the ${run.phase}`}
                </small>
              </span>
            </button>
            <button type="button" className="menu-item" onClick={openHelp}>
              <span className="menu-item__icon">
                <BookOpen size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>How to play</strong>
                <small>Rules, keywords and the type chart</small>
              </span>
            </button>
            <button type="button" className="menu-item" onClick={openSettings}>
              <span className="menu-item__icon">
                <Settings size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>Settings</strong>
                <small>Battle speed, larger text, reduced motion, tips and volume</small>
              </span>
            </button>
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                sfx.play('click');
                setMenuOpen(false);
                setTutorialOpen(true);
              }}
            >
              <span className="menu-item__icon">
                <BookOpen size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>Replay tutorial</strong>
                <small>Map, cards, intent, end turn and catching</small>
              </span>
            </button>
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                actions.toggleMute();
              }}
            >
              <span className="menu-item__icon">
                {meta.muted ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
              </span>
              <span>
                <strong>Sound: {meta.muted ? 'Off' : 'On'}</strong>
                <small>Tap to {meta.muted ? 'unmute' : 'mute'} synthesized sound effects</small>
              </span>
            </button>
            <button type="button" className="menu-item" onClick={openBackup}>
              <span className="menu-item__icon">
                <DatabaseBackup size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>Back up &amp; restore</strong>
                <small>Copy a save code or restore one from another device</small>
              </span>
            </button>
            <button type="button" className="menu-item" onClick={handleExitToTitle}>
              <span className="menu-item__icon">
                <ArrowLeft size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>Save &amp; return to title</strong>
                <small>Keep this run and continue later</small>
              </span>
            </button>
            <button type="button" className="menu-item menu-item--danger" onClick={handleAskAbandon}>
              <span className="menu-item__icon">
                <Trash2 size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>Abandon run</strong>
                <small>
                  {activeRun.gauntlet
                    ? 'End this gauntlet run now. Best score and time stay saved.'
                    : activeRun.summitLeg > 0
                      ? 'End this climb now. Cleared legs stay scored.'
                      : 'End this climb now. It will not be scored.'}
                </small>
              </span>
            </button>
          </div>
        </Modal>
      ) : null}

      {confirmAbandon && activeRun ? (
        <Modal
          title="Abandon this run?"
          onClose={() => {
            sfx.play('click');
            setConfirmAbandon(false);
          }}
          narrow
          footer={
            <>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  sfx.play('click');
                  setConfirmAbandon(false);
                }}
              >
                Keep climbing
              </button>
              <button type="button" className="btn btn-danger" onClick={handleConfirmAbandon}>
                Abandon run
              </button>
            </>
          }
        >
          <p className="confirm-copy">
            {activeRun.gauntlet ? (
              <>
                This ends your Warden Gauntlet. <strong>The unfinished gauntlet will not be scored</strong>. Your best
                gauntlet score, best time and all Spire records stay safe.
              </>
            ) : activeRun.summitLeg > 0 ? (
              <>
                This ends your Summit leg. Your base victory and any cleared Summit legs stay recorded;{' '}
                <strong>the unfinished leg will not be scored</strong>.
              </>
            ) : (
              <>
                Your current climb will be lost and <strong>will not be scored</strong>. Your unlocked starters, best
                score and other records stay safe.
              </>
            )}
          </p>
        </Modal>
      ) : null}

      {pendingReplay && pendingReplayTarget ? (
        <Modal
          title="Replace your climb with this replay?"
          onClose={() => {
            sfx.play('click');
            setPendingReplay(null);
          }}
          narrow
          footer={
            <>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  sfx.play('click');
                  setPendingReplay(null);
                }}
              >
                Keep my climb
              </button>
              <button type="button" className="btn btn-primary" onClick={handleConfirmReplay}>
                Replace &amp; replay
              </button>
            </>
          }
        >
          <p className="confirm-copy">
            All {MAX_RUN_SLOTS} climb slots are full. Your saved climb with{' '}
            <strong>{MONSTERS[pendingReplayTarget.starterId]?.name ?? pendingReplayTarget.starterId}</strong> will be
            replaced by this replay. Your other climbs, records, starters and caught wildkin stay saved.
          </p>
          <p className="confirm-copy confirm-copy__options">
            {pendingReplay.options?.gauntlet ? 'Warden Gauntlet' : 'Replay'}:{' '}
            <strong>{MONSTERS[pendingReplay.starterId]?.name ?? pendingReplay.starterId}</strong>, seed{' '}
            <strong>
              {pendingReplay.options?.seed !== undefined && pendingReplay.options?.seed !== null
                ? formatSeed(pendingReplay.options.seed)
                : 'random'}
            </strong>
            {pendingReplay.options?.oath ? (
              <>
                {' '}
                at <strong>{oathLabel(pendingReplay.options.oath)}</strong>
              </>
            ) : null}
            {pendingReplayChallenge ? (
              <>
                {' '}
                with <strong>{pendingReplayChallenge.name}</strong>
              </>
            ) : null}
            {pendingReplayLoadout ? (
              <>
                {' '}
                using the <strong>{pendingReplayLoadout.name}</strong> deck
              </>
            ) : null}
            {pendingReplayAssisted ? (
              <>
                {' '}
                · <strong>Assisted</strong>
              </>
            ) : null}
            .
          </p>
        </Modal>
      ) : null}

      {settingsOpen ? (
        <Suspense fallback={<OverlayLoading label="Loading settings…" />}>
          <SettingsModal
            settings={meta.settings}
            onChange={actions.updateSettings}
            onClose={() => setSettingsOpen(false)}
          />
        </Suspense>
      ) : null}

      {installOpen ? (
        <Suspense fallback={<OverlayLoading label="Loading install help…" />}>
          <InstallHelp onClose={() => setInstallOpen(false)} />
        </Suspense>
      ) : null}

      {tutorialVisible ? (
        <Suspense fallback={null}>
          <TutorialCoach
            key={tutorialOpen ? 'replay' : activeRun?.id ?? 'tutorial'}
            initialStep={tutorialInitialStep}
            onDone={finishTutorial}
            onSkip={finishTutorial}
          />
        </Suspense>
      ) : null}

      {updateReady && !updateDismissed ? <UpdateToast onUpdate={handleUpdateNow} onDismiss={handleDismissUpdate} /> : null}
    </div>
  );
}
