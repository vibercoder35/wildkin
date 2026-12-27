import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, BookOpen, DatabaseBackup, Play, Trash2, Volume2, VolumeX } from 'lucide-react';
import { sfx } from './audio/sound';
import { useGame } from './game/useGame';
import { BattleScreen } from './components/BattleScreen';
import { BagModal } from './components/BagModal';
import { BackupModal } from './components/BackupModal';
import { DeckModal } from './components/DeckModal';
import { EventScreen } from './components/EventScreen';
import { FieldGuideModal } from './components/FieldGuideModal';
import { HelpContent } from './components/HelpContent';
import { MapScreen } from './components/MapScreen';
import { Modal } from './components/Modal';
import { RestScreen } from './components/RestScreen';
import { ResultScreen } from './components/ResultScreen';
import { RewardScreen } from './components/RewardScreen';
import { ShopScreen } from './components/ShopScreen';
import { TitleScreen } from './components/TitleScreen';

import { formatSeed } from './game/seed';
import { oathLabel } from './game/oath';
import { MONSTERS } from './data/monsters';
import type { StartRunOptions } from './game/types';

type View = 'title' | 'game';

interface PendingReplay {
  starterId: string;
  options?: StartRunOptions;
}

export default function App() {
  const { state, actions } = useGame();
  const { meta, run } = state;
  const [view, setView] = useState<View>(() => (run ? 'game' : 'title'));

  const [helpOpen, setHelpOpen] = useState(false);
  const [deckOpen, setDeckOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [fieldGuideOpen, setFieldGuideOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [pendingReplay, setPendingReplay] = useState<PendingReplay | null>(null);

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

  const handleStart = (starterId: string, options?: StartRunOptions) => {
    actions.newRun(starterId, options);
    setView('game');
  };

  const handleContinue = () => {
    sfx.play('click');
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
    actions.newRun(starterId, options);
    setView('game');
  };

  const activeRun = run && run.phase !== 'won' && run.phase !== 'lost' ? run : null;
  const modalOpen =
    helpOpen || deckOpen || bagOpen || menuOpen || confirmAbandon || fieldGuideOpen || backupOpen || pendingReplay !== null;

  const handleReplayFromGuide = (starterId: string, options?: StartRunOptions) => {
    setFieldGuideOpen(false);
    if (activeRun) {
      setPendingReplay({ starterId, options });
      return;
    }
    actions.newRun(starterId, options);
    setView('game');
  };

  const handleConfirmReplay = () => {
    if (!pendingReplay) return;
    sfx.play('click');
    const next = pendingReplay;
    setPendingReplay(null);
    actions.newRun(next.starterId, next.options);
    setView('game');
  };

  const handleSummitFromResult = () => {
    actions.continueSummit();
  };

  let content: React.ReactNode;
  if (view === 'title' || !run) {
    content = (
      <TitleScreen
        meta={meta}
        savedRun={activeRun}
        onContinue={handleContinue}
        onStart={handleStart}
        muted={meta.muted}
        onMute={actions.toggleMute}
        onHelp={openHelp}
        onFieldGuide={openFieldGuide}
        onBackup={openBackup}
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
            modalOpen={modalOpen}
          />
        );
        break;
      case 'reward':
        content = (
          <RewardScreen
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
          />
        );
        break;
      default:
        content = null;
    }
  }

  return (
    <div className="app">
      {content}

      {run && deckOpen ? <DeckModal run={run} onClose={() => setDeckOpen(false)} /> : null}
      {run && bagOpen ? <BagModal run={run} onClose={() => setBagOpen(false)} /> : null}

      {helpOpen ? (
        <Modal title="How to play" onClose={() => setHelpOpen(false)} className="modal-panel--help">
          <HelpContent />
        </Modal>
      ) : null}

      {fieldGuideOpen ? (
        <FieldGuideModal
          meta={meta}
          onClose={() => setFieldGuideOpen(false)}
          onReplay={handleReplayFromGuide}
        />
      ) : null}
      {backupOpen ? (
        <BackupModal meta={meta} run={run} onClose={() => setBackupOpen(false)} onImport={actions.importSave} />
      ) : null}

      {run && menuOpen && activeRun ? (
        <Modal title="Menu" onClose={() => setMenuOpen(false)} narrow>
          <div className="menu-run">
            <span className="label" style={{ color: 'rgba(245,234,208,.55)' }}>
              Current run
            </span>
            <p>
              Your climb saves after every action. Leave now and the title screen will offer <strong>Continue</strong>.
            </p>
          </div>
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
                <strong>Resume climb</strong>
                <small>Back to the {run.phase === 'battle' ? 'battle' : run.phase}</small>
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
                  {activeRun.summitLeg > 0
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
            {activeRun.summitLeg > 0 ? (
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

      {pendingReplay && activeRun ? (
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
            Your active climb with <strong>{MONSTERS[activeRun.starterId]?.name ?? activeRun.starterId}</strong> will be
            replaced by this replay. Your records, starters and caught wildkin stay saved.
          </p>
          <p className="confirm-copy confirm-copy__options">
            Replay: <strong>{MONSTERS[pendingReplay.starterId]?.name ?? pendingReplay.starterId}</strong>, seed{' '}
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
            .
          </p>
        </Modal>
      ) : null}
    </div>
  );
}
