import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  Check,
  Coins,
  Crown,
  DatabaseBackup,
  Download,
  Flame,
  Hash,
  Heart,
  HeartPulse,
  Layers,
  Lock,
  PawPrint,
  RotateCcw,
  Settings,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { sfx } from '../audio/sound';
import { ElementIcon } from '../art/ElementIcon';
import { MonsterArt } from '../art/MonsterArt';
import { STARTER_IDS, MONSTERS } from '../data/monsters';
import { CARDS as CARD_DEFS } from '../data/cards';
import { ELEMENT_INFO, getCardStats, getMonsterDef } from '../game/rules';
import { getFloorNumber, getTotalFloorNumber } from '../game/map';
import { getDailyStreak } from '../game/records';
import { clampOath, getActiveOathRules, oathLabel, oathRoman } from '../game/oath';
import { formatSeed, getUtcDateKey, msUntilNextUtcMidnight, parseSeed } from '../game/seed';
import { CHALLENGES, getChallenge } from '../game/challenges';
import { getDailyGoal, getDailySetup, isDailyGoalMet } from '../game/daily';
import { BOND_EVOLVED_LEVEL, getBondLevel, getBondProgress } from '../game/progression';
import { ASSIST_OPTIONS, hasAnyAssist, isAssistedRun, normalizeAssists } from '../game/assists';
import {
  LOADOUT_UNLOCK_BOND_LEVEL,
  getStarterLoadout,
  getStarterLoadouts,
  isLoadoutUnlocked,
} from '../game/loadouts';
import { getDailyArchive, getDailyArchiveOptions, type DailyArchiveEntry } from '../game/dailyArchive';
import { formatGauntletTime } from '../game/gauntlet';
import { getEquippedTitle } from '../game/milestones';
import type {
  AssistOptions,
  GameSettings,
  MetaState,
  RunState,
  StartRunOptions,
  StarterLoadoutId,
} from '../game/types';
import { ACT_ROWS, MAX_OATH, MAX_RUN_SLOTS } from '../game/types';
import { CardView } from './CardView';
import { KeywordText } from './KeywordText';
import { Modal } from './Modal';
import '../styles/followup-title.css';

export interface TitleScreenProps {
  meta: MetaState;
  savedRuns: RunState[];
  activeRunId: string | null;
  onContinue: (runId: string) => void;
  onStart: (starterId: string, options: StartRunOptions, replaceRunId?: string) => void;
  onDeleteRun: (runId: string) => void;
  muted: boolean;
  onMute: () => void;
  onHelp: () => void;
  onFieldGuide: () => void;
  onBackup: () => void;
  /** Optional shell hooks: settings, install, and tutorial replay. */
  settings?: GameSettings;
  onSettings?: () => void;
  onInstall?: () => void;
  onReplayTutorial?: () => void;
}

function savedPlaceLabelFor(run: RunState): string {
  if (run.gauntlet) return `Gauntlet · Round ${run.gauntlet.round}/${run.gauntlet.totalRounds}`;
  const summitLeg = run.summitLeg ?? 0;
  return summitLeg > 0
    ? `Summit ${summitLeg}, floor ${getTotalFloorNumber(run)}`
    : `floor ${getFloorNumber(run)}`;
}

const FIREFLY_STYLES = [
  { left: '12%', top: '28%', delay: '0s', duration: '7s' },
  { left: '22%', top: '62%', delay: '1.4s', duration: '9s' },
  { left: '38%', top: '18%', delay: '2.2s', duration: '8s' },
  { left: '54%', top: '46%', delay: '0.6s', duration: '10s' },
  { left: '66%', top: '72%', delay: '3s', duration: '8.5s' },
  { left: '74%', top: '24%', delay: '1.1s', duration: '7.5s' },
  { left: '86%', top: '52%', delay: '2.7s', duration: '9.5s' },
  { left: '46%', top: '80%', delay: '1.8s', duration: '8s' },
];

export function TitleScreen({
  meta,
  savedRuns,
  activeRunId,
  onContinue,
  onStart,
  onDeleteRun,
  muted,
  onMute,
  onHelp,
  onFieldGuide,
  onBackup,
  settings,
  onSettings,
  onInstall,
  onReplayTutorial,
}: TitleScreenProps) {
  const unlocked = meta.unlockedStarters;
  const fallbackStarter = unlocked.includes(meta.lastStarterId) ? meta.lastStarterId : unlocked[0] ?? 'emberkit';
  const [selectedId, setSelectedId] = useState(fallbackStarter);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(() => activeRunId ?? savedRuns[0]?.id ?? null);
  const [confirmNew, setConfirmNew] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [starterCardsOpen, setStarterCardsOpen] = useState(false);
  const [seedInput, setSeedInput] = useState('');
  const [dailyDate, setDailyDate] = useState<string | null>(null);
  const [oath, setOath] = useState(0);
  const [challengeId, setChallengeId] = useState('');
  const [selectedLoadout, setSelectedLoadout] = useState<StarterLoadoutId>('classic');
  const [assists, setAssists] = useState<AssistOptions>({ extraHp: false, softerEnemies: false });
  const [pendingArchiveEntry, setPendingArchiveEntry] = useState<DailyArchiveEntry | null>(null);
  const [confirmGauntlet, setConfirmGauntlet] = useState(false);
  const [todayKey, setTodayKey] = useState(() => getUtcDateKey());
  const dailySetup = useMemo(() => getDailySetup(todayKey), [todayKey]);
  const today = useMemo(() => ({ dateKey: todayKey, seed: dailySetup.seed }), [todayKey, dailySetup.seed]);

  const unlockedOath = clampOath(meta.oathUnlocked ?? 0);
  const dailyActive = dailyDate !== null && dailyDate === today.dateKey;
  const selectedChallenge = getChallenge(challengeId);
  const randomStarterChallenge = selectedChallenge?.id === 'random_starter';
  const monoElementChallenge = selectedChallenge?.id === 'mono_element';
  const selectedOath = dailyActive ? dailySetup.oath : Math.min(oath, unlockedOath);
  const archiveEntries = useMemo(() => getDailyArchive(todayKey, meta.dailyResults), [todayKey, meta.dailyResults]);
  const equippedTitle = getEquippedTitle(meta);

  useEffect(() => {
    let timer: number | null = null;
    const refresh = () => setTodayKey(getUtcDateKey());
    const schedule = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        refresh();
        schedule();
      }, msUntilNextUtcMidnight());
    };
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      refresh();
      schedule();
    };
    schedule();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, []);

  useEffect(() => {
    if (!unlocked.includes(selectedId)) setSelectedId(fallbackStarter);
  }, [unlocked, selectedId, fallbackStarter]);

  useEffect(() => {
    if (oath > unlockedOath) setOath(unlockedOath);
  }, [oath, unlockedOath]);

  const displayStarterId = dailyActive ? dailySetup.starterId : selectedId;
  const selectedDef = MONSTERS[displayStarterId] ?? getMonsterDef(selectedId);
  const selectedInfo = ELEMENT_INFO[selectedDef.element];
  const voltfinLocked = !unlocked.includes('voltfin');
  const starterLockedForSetup = dailyActive || randomStarterChallenge;
  const loadoutOptions = getStarterLoadouts(displayStarterId);
  const selectedBondProgress = getBondProgress(meta.bonds?.[displayStarterId] ?? 0);
  const alternateLoadoutUnlocked =
    isLoadoutUnlocked('alternate', selectedBondProgress.level) &&
    loadoutOptions.some((option) => option.id === 'alternate');
  const activeLoadoutId: StarterLoadoutId =
    !starterLockedForSetup && selectedLoadout === 'alternate' && alternateLoadoutUnlocked ? 'alternate' : 'classic';
  const activeLoadout = getStarterLoadout(displayStarterId, activeLoadoutId);
  const starterDeckGroups = useMemo(() => {
    const counts = new Map<string, { cardId: string; copies: number }>();
    for (const entry of getStarterLoadout(displayStarterId, activeLoadoutId).deck) {
      if (!CARD_DEFS[entry.cardId]) continue;
      const current = counts.get(entry.cardId);
      if (current) current.copies += entry.copies;
      else counts.set(entry.cardId, { cardId: entry.cardId, copies: entry.copies });
    }
    return Array.from(counts.values());
  }, [displayStarterId, activeLoadoutId]);
  const starterDeckTotal = starterDeckGroups.reduce((sum, entry) => sum + entry.copies, 0);
  const assistsActive = !dailyActive && hasAnyAssist(assists);
  const assistSuffix = assistsActive ? ' (Assisted)' : '';
  const alternateBondPoints = Math.min(8, Math.max(0, selectedBondProgress.points));

  useEffect(() => {
    setSelectedLoadout('classic');
  }, [displayStarterId]);

  useEffect(() => {
    if ((starterLockedForSetup || !alternateLoadoutUnlocked) && selectedLoadout !== 'classic') {
      setSelectedLoadout('classic');
    }
  }, [starterLockedForSetup, alternateLoadoutUnlocked, selectedLoadout]);

  useEffect(() => {
    if (selectedSlotId && savedRuns.some((run) => run.id === selectedSlotId)) return;
    setSelectedSlotId(
      activeRunId && savedRuns.some((run) => run.id === activeRunId) ? activeRunId : savedRuns[0]?.id ?? null,
    );
  }, [savedRuns, activeRunId, selectedSlotId]);

  const trimmedSeed = seedInput.trim();
  const parsedSeed = trimmedSeed.length > 0 ? parseSeed(trimmedSeed) : null;
  const seedError = trimmedSeed.length > 0 && parsedSeed === null;
  const todayDailyResult = meta.dailyResults?.[today.dateKey] ?? null;
  const dailyGoal = getDailyGoal(today.dateKey);
  const dailyGoalMet = isDailyGoalMet(todayDailyResult, today.dateKey);
  const dailyAttempts = meta.dailyAttempts?.[today.dateKey] ?? 0;
  const dailyScored = dailyAttempts === 0;
  const dailyStreak = getDailyStreak(meta.dailyResults, today.dateKey);
  const selectedRun = savedRuns.find((run) => run.id === selectedSlotId) ?? savedRuns[0] ?? null;
  const savedDef = selectedRun ? getMonsterDef(selectedRun.starterId) : null;
  const slotsFull = savedRuns.length >= MAX_RUN_SLOTS;
  const savedOath = selectedRun ? clampOath(selectedRun.oath ?? 0) : 0;
  const savedSummitLeg = selectedRun?.summitLeg ?? 0;
  const savedPlaceLabel = selectedRun ? savedPlaceLabelFor(selectedRun) : '';
  const confirmDeleteRun = confirmDeleteId ? savedRuns.find((run) => run.id === confirmDeleteId) ?? null : null;

  const startStarterId = dailyActive ? dailySetup.starterId : selectedId;
  const buildStartOptions = (): StartRunOptions => {
    if (dailyActive) {
      return {
        seed: today.seed,
        oath: dailySetup.oath,
        isDaily: true,
        dailyDate: today.dateKey,
        challengeId: null,
        loadout: 'classic',
      };
    }
    return {
      seed: parsedSeed ?? undefined,
      oath: selectedOath,
      isDaily: false,
      dailyDate: undefined,
      challengeId: selectedChallenge?.id ?? null,
      loadout: activeLoadoutId,
      ...(assistsActive ? { assists: normalizeAssists(assists) } : {}),
    };
  };

  const pickStarter = (id: string) => {
    if (starterLockedForSetup) return;
    if (!unlocked.includes(id)) {
      sfx.play('error');
      return;
    }
    if (id !== selectedId) {
      setSelectedId(id);
      setSelectedLoadout('classic');
      sfx.play('select');
    }
  };

  const pickLoadout = (id: StarterLoadoutId) => {
    if (starterLockedForSetup) return;
    if (id === 'alternate' && !alternateLoadoutUnlocked) {
      sfx.play('error');
      return;
    }
    if (id !== activeLoadoutId) {
      setSelectedLoadout(id);
      sfx.play('select');
    }
  };

  const toggleAssist = (id: keyof AssistOptions) => {
    sfx.play('select');
    setAssists((current) => ({ ...current, [id]: !current[id] }));
  };

  const startArchiveEntry = (entry: DailyArchiveEntry, replaceRunId?: string) => {
    sfx.play('card');
    onStart(entry.setup.starterId, getDailyArchiveOptions(entry), replaceRunId);
  };

  const handleArchiveEntry = (entry: DailyArchiveEntry) => {
    if (slotsFull) {
      sfx.play('click');
      setPendingArchiveEntry(entry);
      return;
    }
    startArchiveEntry(entry);
  };

  const confirmArchiveRun = () => {
    if (!pendingArchiveEntry) return;
    const replaceRunId = slotsFull ? selectedRun?.id ?? savedRuns[0]?.id : undefined;
    const entry = pendingArchiveEntry;
    setPendingArchiveEntry(null);
    startArchiveEntry(entry, replaceRunId);
  };

  const pickChallenge = (id: string) => {
    sfx.play('select');
    setChallengeId((current) => (current === id ? '' : id));
  };

  const handleSeedChange = (value: string) => {
    const next = value
      .toUpperCase()
      .replace(/[^0-9A-Z]/g, '')
      .slice(0, 7);
    setSeedInput(next);
    if (dailyDate !== null) setDailyDate(null);
  };

  const toggleDaily = () => {
    sfx.play('select');
    if (dailyActive) {
      setSeedInput('');
      setDailyDate(null);
      return;
    }
    setSeedInput(formatSeed(today.seed));
    setDailyDate(today.dateKey);
  };

  const pickOath = (rank: number) => {
    if (rank > unlockedOath) {
      sfx.play('error');
      return;
    }
    if (rank !== selectedOath) {
      setOath(rank);
      sfx.play('select');
    }
  };

  const handleStartClick = () => {
    if (seedError) {
      sfx.play('error');
      return;
    }
    if (slotsFull) {
      sfx.play('click');
      setConfirmNew(true);
      return;
    }
    sfx.play('card');
    onStart(startStarterId, buildStartOptions());
  };

  const confirmNewRun = () => {
    if (seedError) return;
    const replaceRunId = slotsFull ? selectedRun?.id ?? savedRuns[0]?.id : undefined;
    setConfirmNew(false);
    sfx.play('card');
    onStart(startStarterId, buildStartOptions(), replaceRunId);
  };

  const buildGauntletOptions = (): StartRunOptions => ({
    gauntlet: true,
    seed: parsedSeed ?? undefined,
    loadout: activeLoadoutId,
    oath: 0,
    challengeId: null,
    isDaily: false,
    assists: undefined,
  });

  const handleGauntletClick = () => {
    if (dailyActive || seedError) {
      sfx.play('error');
      return;
    }
    if (slotsFull) {
      sfx.play('click');
      setConfirmGauntlet(true);
      return;
    }
    sfx.play('card');
    onStart(selectedId, buildGauntletOptions());
  };

  const confirmGauntletRun = () => {
    if (dailyActive || seedError) return;
    const replaceRunId = slotsFull ? selectedRun?.id ?? savedRuns[0]?.id : undefined;
    setConfirmGauntlet(false);
    sfx.play('card');
    onStart(selectedId, buildGauntletOptions(), replaceRunId);
  };

  const selectSlot = (runId: string) => {
    if (runId === selectedSlotId) return;
    sfx.play('select');
    setSelectedSlotId(runId);
  };

  const confirmDeleteSlot = () => {
    if (!confirmDeleteId) return;
    sfx.play('click');
    onDeleteRun(confirmDeleteId);
    setConfirmDeleteId(null);
  };

  const seedSummary = dailyActive
    ? `Daily Spire seed ${formatSeed(today.seed)}`
    : parsedSeed !== null
      ? `seed ${formatSeed(parsedSeed)}`
      : 'a random seed';
  const dailyPracticeNote = dailyScored
    ? 'First try today is scored.'
    : `Practice run — today's scored try is already used (${dailyAttempts} ${dailyAttempts === 1 ? 'try' : 'tries'}).`;

  return (
    <div className="title-screen">
      <div className="title-scene" aria-hidden="true">
        <div className="title-moon" />
        <div className="title-stars" />
        <svg className="title-hills" viewBox="0 0 1440 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <defs>
            <linearGradient id="title-hill-far" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1f4f3d" />
              <stop offset="100%" stopColor="#0e2c22" />
            </linearGradient>
            <linearGradient id="title-hill-mid" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#163c2e" />
              <stop offset="100%" stopColor="#0a2119" />
            </linearGradient>
            <linearGradient id="title-hill-near" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0d271f" />
              <stop offset="100%" stopColor="#06120e" />
            </linearGradient>
          </defs>
          <path d="M0 372 C 150 320 300 350 450 300 C 610 246 760 310 920 268 C 1090 224 1240 286 1440 236 L 1440 560 L 0 560 Z" fill="url(#title-hill-far)" opacity="0.9" />
          <path d="M0 430 C 180 392 360 430 560 388 C 760 346 900 402 1100 362 C 1240 334 1350 362 1440 340 L 1440 560 L 0 560 Z" fill="url(#title-hill-mid)" />
          <g fill="#0b241c" opacity="0.9">
            <path d="M90 470 L118 380 L146 470 Z M130 470 L156 400 L182 470 Z M250 480 L284 370 L318 480 Z M305 480 L330 405 L355 480 Z M1160 462 L1192 360 L1224 462 Z M1214 465 L1240 392 L1266 465 Z M1320 470 L1352 380 L1384 470 Z" />
          </g>
          <path d="M0 486 C 220 448 400 478 620 446 C 850 412 1010 470 1210 436 C 1310 420 1380 430 1440 420 L 1440 560 L 0 560 Z" fill="url(#title-hill-near)" />
          <g fill="#06120e" opacity="0.85">
            <path d="M40 560 L74 452 L108 560 Z M116 560 L144 478 L172 560 Z M1262 560 L1298 448 L1334 560 Z M1350 560 L1380 478 L1410 560 Z" />
          </g>
        </svg>
        <div className="title-boss">
          <MonsterArt monsterId="gloomstag" />
        </div>
        <div className="title-fireflies">
          {FIREFLY_STYLES.map((style, index) => (
            <span
              key={index}
              style={{
                left: style.left,
                top: style.top,
                animationDelay: style.delay,
                animationDuration: style.duration,
              }}
            />
          ))}
        </div>
        <div className="title-mist" />
      </div>

      <header className="title-topbar">
        <div className="title-topbar__brand">
          <span className="title-brand-mark" aria-hidden="true">
            W
          </span>
          <span>Wildkin</span>
        </div>
        <div className="title-topbar__actions">
          <span className="offline-pill hide-xs">
            <Check size={13} strokeWidth={3} aria-hidden="true" /> Plays offline
          </span>
          {onInstall ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm title-install"
              onClick={onInstall}
              aria-label="Install Wildkin"
              title="Install Wildkin"
            >
              <Download size={16} aria-hidden="true" />
              <span className="title-topbar__label">Install</span>
            </button>
          ) : null}
          {onSettings ? (
            <button
              type="button"
              className="icon-btn title-settings"
              onClick={onSettings}
              aria-label="Settings"
              title="Settings: battle speed, text size, motion and volume"
            >
              <Settings size={18} aria-hidden="true" />
            </button>
          ) : null}
          <button
            type="button"
            className="icon-btn"
            onClick={onMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            title={muted ? 'Unmute sound' : 'Mute sound'}
          >
            {muted ? <VolumeX size={19} aria-hidden="true" /> : <Volume2 size={19} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="icon-btn title-backup"
            onClick={onBackup}
            aria-label="Back up and restore saves"
            title="Back up and restore saves"
          >
            <DatabaseBackup size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm title-field-guide"
            onClick={onFieldGuide}
            aria-label="Field guide"
            title="Field guide"
          >
            <PawPrint size={16} aria-hidden="true" />
            <span className="title-topbar__label">Field guide</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm title-help"
            onClick={onHelp}
            aria-label="How to play"
            title="How to play"
          >
            <BookOpen size={16} aria-hidden="true" />
            <span className="title-topbar__label">How to play</span>
          </button>
        </div>
      </header>

      <main className="title-hero">
        <section className="title-copy">
          {equippedTitle ? (
            <div className="title-profile-badge" aria-label={`Profile title: ${equippedTitle.title}`}>
              <Award size={14} aria-hidden="true" />
              <span>{equippedTitle.title}</span>
              <small>Profile title</small>
            </div>
          ) : null}
          <p className="title-kicker">A monster-taming roguelike deckbuilder</p>
          <h1 className="title-logo">Wildkin</h1>
          <p className="title-tagline">Catch wildkin. Build your deck. Climb the Verdant Spire.</p>
          <p className="title-pitch">
            Weaken wild creatures to recruit them, weave their signature cards into your party’s deck, and outplay a
            Grove Warden waiting at the crown of the Spire.
          </p>
          <div className="title-tags" aria-label="Game features">
            <span className="title-tag">
              <Layers size={15} aria-hidden="true" /> 13-floor climb
            </span>
            <span className="title-tag">
              <Sparkles size={15} aria-hidden="true" /> Catch &amp; bond
            </span>
            <span className="title-tag">
              <Swords size={15} aria-hidden="true" /> 3-on-3 party tactics
            </span>
          </div>
        </section>

        <section className="title-right" aria-label="Expedition setup">
          {savedRuns.length > 0 && selectedRun && savedDef ? (
            <div className="title-continue surface anim-rise">
              <div className="title-continue__art" style={{ background: `radial-gradient(circle at 50% 40%, ${ELEMENT_INFO[savedDef.element].soft}, ${ELEMENT_INFO[savedDef.element].color}55 70%, transparent)` }}>
                <MonsterArt monsterId={savedDef.id} />
              </div>
              <div className="title-continue__body">
                <span className="label" style={{ color: '#f6c453' }}>
                  Expedition in progress{savedRuns.length > 1 ? ` · ${savedRuns.length} of ${MAX_RUN_SLOTS} slots` : ''}
                </span>
                <h2>
                  {savedDef.name} ·{' '}
                  {selectedRun.gauntlet
                    ? `Warden Gauntlet · Round ${selectedRun.gauntlet.round}/${selectedRun.gauntlet.totalRounds}`
                    : savedSummitLeg > 0
                      ? `Summit ${savedSummitLeg} · Floor ${getTotalFloorNumber(selectedRun)}`
                      : `Floor ${getFloorNumber(selectedRun)} of ${ACT_ROWS + 1}`}
                </h2>
                <div className="title-continue__stats">
                  <span>
                    <Heart size={13} aria-hidden="true" /> {selectedRun.party.reduce((sum, m) => sum + Math.max(0, m.hp), 0)} party HP
                  </span>
                  <span>
                    <Coins size={13} aria-hidden="true" /> {selectedRun.gold} gold
                  </span>
                  <span>
                    <Layers size={13} aria-hidden="true" /> {selectedRun.deck.length} cards
                  </span>
                  {savedOath > 0 ? (
                    <span>
                      <Crown size={13} aria-hidden="true" /> Oath {oathRoman(savedOath)}
                    </span>
                  ) : null}
                  {selectedRun.isDaily ? (
                    <span>
                      <CalendarDays size={13} aria-hidden="true" />{' '}
                      {selectedRun.dailyArchive ? 'Daily archive' : 'Daily'}
                      {selectedRun.dailyDate ? ` · ${selectedRun.dailyDate}` : ''}
                      {selectedRun.dailyPractice ? ' · Practice' : ''}
                    </span>
                  ) : null}
                  {isAssistedRun(selectedRun) ? (
                    <span>
                      <HeartPulse size={13} aria-hidden="true" /> Assisted
                    </span>
                  ) : null}
                  {getChallenge(selectedRun.challengeId) ? (
                    <span>
                      <Trophy size={13} aria-hidden="true" /> {getChallenge(selectedRun.challengeId)?.name}
                    </span>
                  ) : null}
                  <span>
                    <Hash size={13} aria-hidden="true" /> Seed {formatSeed(selectedRun.seed)}
                  </span>
                </div>

                <div className="title-slots" role="list" aria-label="Saved climbs">
                  {savedRuns.map((slotRun, index) => {
                    const slotDef = getMonsterDef(slotRun.starterId);
                    const slotInfo = ELEMENT_INFO[slotDef.element];
                    const slotOath = clampOath(slotRun.oath ?? 0);
                    const slotSelected = slotRun.id === selectedRun.id;
                    const slotPlace = savedPlaceLabelFor(slotRun);
                    return (
                      <div
                        key={slotRun.id}
                        className={`title-slot ${slotSelected ? 'is-active' : ''}`}
                        role="listitem"
                      >
                        <button
                          type="button"
                          className="title-slot__main"
                          onClick={() => selectSlot(slotRun.id)}
                          aria-pressed={slotSelected}
                          aria-label={`${slotDef.name}, ${slotPlace}${slotOath > 0 ? `, Oath ${oathRoman(slotOath)}` : ''}${
                            slotRun.dailyArchive ? ', Daily archive practice' : slotRun.isDaily ? ', Daily Spire' : ''
                          }${isAssistedRun(slotRun) ? ', Assisted' : ''}, slot ${index + 1}`}
                        >
                          <span
                            className="title-slot__art"
                            style={{ background: `radial-gradient(circle at 50% 40%, ${slotInfo.soft}, ${slotInfo.color}55 70%, transparent)` }}
                            aria-hidden="true"
                          >
                            <MonsterArt monsterId={slotDef.id} />
                          </span>
                          <span className="title-slot__body">
                            <strong>
                              {slotDef.name} · {slotPlace}
                            </strong>
                            <span>
                              {slotRun.deck.length} cards · {slotRun.gold} gold
                              {slotOath > 0 ? ` · Oath ${oathRoman(slotOath)}` : ''}
                              {slotRun.isDaily ? ` · ${slotRun.dailyArchive ? 'Daily archive' : 'Daily'}` : ''}
                              {slotRun.isDaily && slotRun.dailyPractice ? ' · Practice' : ''}
                              {isAssistedRun(slotRun) ? ' · Assisted' : ''}
                              {getChallenge(slotRun.challengeId) ? ` · ${getChallenge(slotRun.challengeId)?.name}` : ''}
                            </span>
                          </span>
                          <span className="title-slot__tag">Slot {index + 1}</span>
                        </button>
                        <button
                          type="button"
                          className="title-slot__delete"
                          onClick={() => {
                            sfx.play('click');
                            setConfirmDeleteId(slotRun.id);
                          }}
                          aria-label={`Abandon saved climb: ${slotDef.name}, ${slotPlace}`}
                          title="Abandon saved climb"
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>
                <p className="title-slots__note">
                  {savedRuns.length} of {MAX_RUN_SLOTS} climb slots used · New climbs use a free slot.
                </p>

                <button
                  type="button"
                  className="btn btn-gold btn-block"
                  onClick={() => {
                    sfx.play('click');
                    onContinue(selectedRun.id);
                  }}
                >
                  {selectedRun.gauntlet ? 'Continue gauntlet' : 'Continue climb'}
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : null}

          <div className="title-panel paper anim-rise" style={{ animationDelay: '80ms' }}>
            <div className="title-panel__head">
              <span className="label title-panel__label">Expedition</span>
              <h2>
                {dailyActive
                  ? "Today's Daily Spire"
                  : randomStarterChallenge
                    ? 'Wild Card challenge'
                    : 'Choose your starter'}
              </h2>
              <p>
                {dailyActive
                  ? 'Fixed starter, Oath and one rotating rule for every player today (UTC).'
                  : randomStarterChallenge
                    ? 'Your starter is chosen at random when the climb begins.'
                    : 'Each starter brings four signature cards and a different way to fight.'}
              </p>
            </div>

            <div className={`starter-grid ${starterLockedForSetup ? 'is-setup-locked' : ''}`} role="group" aria-label="Starter wildkin">
              {STARTER_IDS.map((id) => {
                const def = MONSTERS[id];
                if (!def) return null;
                const info = ELEMENT_INFO[def.element];
                const locked = !unlocked.includes(id) && !(dailyActive && id === dailySetup.starterId);
                const selected = !randomStarterChallenge && id === displayStarterId && (!locked || dailyActive);
                return (
                  <button
                    key={id}
                    type="button"
                    className={`starter-pick ${selected ? 'is-selected' : ''} ${locked ? 'is-locked' : ''} ${starterLockedForSetup ? 'is-fixed' : ''}`}
                    style={{ '--pick-color': info.color, '--pick-soft': info.soft } as CSSProperties}
                    onClick={() => pickStarter(id)}
                    aria-pressed={selected}
                    disabled={starterLockedForSetup}
                    title={dailyActive ? 'Daily Spire uses a fixed starter' : randomStarterChallenge ? 'Wild Card picks a random starter' : undefined}
                    aria-label={locked ? `${def.name}, locked. Defeat a Grove Warden to unlock.` : `${def.name}, ${info.label}, ${def.maxHp} HP`}
                  >
                    <span className="starter-pick__art">
                      <MonsterArt monsterId={id} evolved={getBondLevel(meta.bonds?.[id] ?? 0) >= BOND_EVOLVED_LEVEL} />
                      {locked ? (
                        <span className="starter-pick__lock">
                          <Lock size={17} aria-hidden="true" />
                        </span>
                      ) : null}
                    </span>
                    <span className="starter-pick__meta">
                      <strong>{def.name}</strong>
                      <span>
                        <ElementIcon element={def.element} /> {locked ? 'Locked' : `${info.label} · ${def.maxHp} HP`}
                      </span>
                    </span>
                    {selected ? (
                      <span className="starter-pick__check" aria-hidden="true">
                        <Check size={15} strokeWidth={3} />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="starter-detail" style={{ borderColor: `${selectedInfo.color}66` }}>
              <div className="starter-detail__top">
                <div>
                  <h3>
                    {selectedDef.name} <span>{selectedDef.title}</span>
                  </h3>
                  <p>{selectedDef.flavor}</p>
                </div>
                <div className="starter-detail__hp">
                  <span>
                    <Heart size={14} aria-hidden="true" /> {selectedDef.maxHp} HP
                  </span>
                  <span>
                    <Shield size={14} aria-hidden="true" /> {starterDeckTotal}-card deck
                  </span>
                </div>
              </div>
              <div className="starter-detail__cards">
                <div className="starter-detail__cards-label starter-cards__label-row">
                  <span>Signature cards</span>
                  <button
                    type="button"
                    className="starter-cards__open"
                    onClick={() => {
                      sfx.play('click');
                      setStarterCardsOpen(true);
                    }}
                    aria-label={`View full opening deck and signature cards for ${selectedDef.name}`}
                  >
                    <Layers size={13} aria-hidden="true" />
                    Full deck &amp; cards
                  </button>
                </div>
                <div className="starter-card-chips">
                  {selectedDef.signatureCards.map((cardId) => {
                    const card = CARD_DEFS[cardId];
                    if (!card) return null;
                    return (
                      <span className="starter-card-chip" key={cardId}>
                        <ElementIcon element={card.element} />
                        {card.name}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            {!starterLockedForSetup ? (
              <div className="loadout-box" role="group" aria-label="Opening deck">
                <div className="loadout-box__head">
                  <span className="loadout-box__title">
                    <Layers size={14} aria-hidden="true" /> Opening deck
                  </span>
                  <span className="loadout-box__hint">
                    {alternateLoadoutUnlocked
                      ? `${loadoutOptions.find((option) => option.id === 'alternate')?.name ?? 'Alternate deck'} unlocked by ${selectedDef.name} bond.`
                      : `Alternate deck unlocks at Bond Lv ${LOADOUT_UNLOCK_BOND_LEVEL} for ${selectedDef.name}.`}
                  </span>
                </div>
                <div className="loadout-picks">
                  {loadoutOptions.map((option) => {
                    const locked = option.id === 'alternate' && !alternateLoadoutUnlocked;
                    const active = activeLoadoutId === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        className={`loadout-pick ${active ? 'is-selected' : ''} ${locked ? 'is-locked' : ''}`}
                        data-loadout={option.id}
                        onClick={() => pickLoadout(option.id)}
                        aria-pressed={active}
                        disabled={locked}
                        title={
                          locked
                            ? `Reach Bond Lv ${LOADOUT_UNLOCK_BOND_LEVEL} (${alternateBondPoints}/8 pts) to unlock ${option.name}.`
                            : `${option.name} — ${option.description}`
                        }
                        aria-label={
                          locked
                            ? `${option.name} alternate deck, locked. Bond Lv ${LOADOUT_UNLOCK_BOND_LEVEL} (${alternateBondPoints}/8 pts).`
                            : `${option.name} deck: ${option.description}`
                        }
                      >
                        {locked ? <Lock size={13} aria-hidden="true" /> : null}
                        <span>
                          <strong>{option.name}</strong>
                          <small>
                            {locked
                              ? `Bond Lv ${LOADOUT_UNLOCK_BOND_LEVEL} (${alternateBondPoints}/8 pts)`
                              : option.description}
                          </small>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {!dailyActive ? (
              <div className="assist-box" role="group" aria-label="Assist options">
                <div className="assist-box__head">
                  <span className="assist-box__title">
                    <HeartPulse size={14} aria-hidden="true" /> Assist mode
                  </span>
                  <span className="assist-box__hint">
                    Assisted runs are marked Assisted and do not set records, best scores or unlocks.
                  </span>
                </div>
                <div className="assist-toggles">
                  {ASSIST_OPTIONS.map((option) => {
                    const checked = assists[option.id];
                    return (
                      <label
                        key={option.id}
                        className={`assist-toggle-row ${checked ? 'is-on' : ''}`}
                        title={option.description}
                      >
                        <input
                          type="checkbox"
                          className="assist-toggle"
                          data-assist={option.id}
                          checked={checked}
                          onChange={() => toggleAssist(option.id)}
                        />
                        <span>{option.label}</span>
                        <span className="sr-only"> — {option.description}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className="seed-box">
              <div className="seed-box__row">
                <label className="seed-box__label" htmlFor="title-seed-input">
                  Seed
                </label>
                <div className={`seed-field ${dailyActive ? 'is-daily' : ''} ${seedError ? 'is-invalid' : ''}`}>
                  <Hash size={14} aria-hidden="true" />
                  <input
                    id="title-seed-input"
                    className="title-seed-input"
                    type="text"
                    value={seedInput}
                    onChange={(event) => handleSeedChange(event.target.value)}
                    placeholder="Random"
                    maxLength={7}
                    autoComplete="off"
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-label="Seed code"
                    aria-invalid={seedError}
                    aria-describedby={seedError ? 'title-seed-error' : undefined}
                    title="Leave empty for a random seed"
                  />
                </div>
                <button
                  type="button"
                  className={`btn btn-ghost btn-sm title-daily-btn ${dailyActive ? 'is-active' : ''}`}
                  onClick={toggleDaily}
                  aria-pressed={dailyActive}
                  title={
                    dailyActive
                      ? 'Leave the Daily Spire seed'
                      : `Use today's Daily Spire seed (${formatSeed(today.seed)})${dailyStreak.current > 0 ? ` · Current streak: ${dailyStreak.current} day${dailyStreak.current === 1 ? '' : 's'}` : ''}`
                  }
                >
                  <CalendarDays size={15} aria-hidden="true" />
                  {dailyActive ? 'Daily on' : 'Daily'}
                  {dailyStreak.current > 0 ? (
                    <>
                      <span className="title-daily-streak" aria-hidden="true">
                        <Flame size={11} strokeWidth={2.8} />
                        {dailyStreak.current}
                      </span>
                      <span className="sr-only">, {dailyStreak.current} day Daily streak</span>
                    </>
                  ) : null}
                </button>
              </div>
              {seedError ? (
                <p className="seed-box__hint">
                  <span id="title-seed-error" className="title-seed-error" role="alert">
                    Use 1–7 letters or numbers (0–9, A–Z).
                  </span>
                </p>
              ) : dailyActive ? (
                <p className="seed-box__hint">
                  <span className="seed-note">
                    Daily Spire — fixed starter, fixed Oath and one shared seed for every player today (UTC).
                    {dailyStreak.current > 0
                      ? ` · Streak ${dailyStreak.current} day${dailyStreak.current === 1 ? '' : 's'}`
                      : ''}
                  </span>
                </p>
              ) : parsedSeed !== null ? (
                <p className="seed-box__hint">
                  <span className="seed-note">
                    Seed <strong>{formatSeed(parsedSeed)}</strong> — this climb replays the same run.
                  </span>
                </p>
              ) : null}
              <div className={`daily-setup ${dailyActive ? 'is-active' : ''}`} aria-label="Today's Daily Spire setup">
                <div className="daily-setup__head">
                  <span>
                    <CalendarDays size={13} aria-hidden="true" /> Today's Daily Spire · {today.dateKey}
                  </span>
                  <span className={`daily-setup__status ${dailyScored ? 'is-scored' : 'is-practice'}`}>
                    {dailyScored ? 'Scored first try' : 'Practice only'}
                  </span>
                </div>
                <p className="daily-setup__line">
                  <strong>{MONSTERS[dailySetup.starterId]?.name ?? dailySetup.starterId}</strong> ·{' '}
                  <strong>{oathLabel(dailySetup.oath)}</strong> · Rule:{' '}
                  <strong>{dailySetup.rule.name}</strong> — {dailySetup.rule.description}
                </p>
                <p className="daily-setup__note daily-setup__goal" data-daily-goal={dailyGoalMet ? 'met' : 'open'}>
                  Today's goal: <strong>{dailyGoal.label}</strong> — {dailyGoalMet ? 'met' : 'not met yet'}.
                </p>
                <p className="daily-setup__note">
                  {dailyPracticeNote} Seed {formatSeed(today.seed)}.
                </p>
              </div>
              <details className="daily-archive">
                <summary>
                  <CalendarDays size={13} aria-hidden="true" /> Daily archive · last 7 days
                </summary>
                <div className="daily-archive__body">
                  <p className="daily-archive__note">
                    Replay a past Daily as unscored practice. Archive runs never change streaks, records or attempts.
                  </p>
                  <ul className="daily-archive__list">
                    {archiveEntries.map((entry) => (
                      <li key={entry.date} className="daily-archive-row" data-date={entry.date}>
                        <div className="daily-archive-row__info">
                          <span className="daily-archive-row__date">{entry.date}</span>
                          <span className="daily-archive-row__meta">
                            {MONSTERS[entry.setup.starterId]?.name ?? entry.setup.starterId} · {oathLabel(entry.setup.oath)} ·{' '}
                            {entry.setup.rule.name}
                          </span>
                          <span className="daily-archive-row__result">
                            {entry.result
                              ? `${Math.max(0, Number(entry.result.score) || 0).toLocaleString('en-US')} pts · ${
                                  entry.result.won ? 'Won' : `Floor ${Number(entry.result.floor) || 0}`
                                }`
                              : 'Not played'}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm daily-archive-play"
                          onClick={() => handleArchiveEntry(entry)}
                          aria-label={`${entry.played ? 'Replay' : 'Play'} Daily for ${entry.date} as practice`}
                        >
                          <RotateCcw size={13} aria-hidden="true" />
                          {entry.played ? 'Replay' : 'Play'}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
              {todayDailyResult ? (
                <p className="seed-daily-result">
                  <Sparkles size={13} aria-hidden="true" />
                  <span>
                    Today's Daily: <strong>{(Number(todayDailyResult.score) || 0).toLocaleString('en-US')} pts</strong>{' '}
                    with {MONSTERS[todayDailyResult.starterId]?.name ?? todayDailyResult.starterId} (
                    {todayDailyResult.won
                      ? Number(todayDailyResult.floor) > 13
                        ? `Warden down · Floor ${Number(todayDailyResult.floor) || 0}`
                        : 'Won'
                      : `Floor ${Number(todayDailyResult.floor) || 0}`})
                    {dailyStreak.current > 0
                      ? ` · Streak ${dailyStreak.current} day${dailyStreak.current === 1 ? '' : 's'}`
                      : ''}
                  </span>
                </p>
              ) : null}
            </div>

            {!dailyActive ? (
              <div className="challenge-box" role="group" aria-label="Optional challenge">
                <div className="challenge-box__head">
                  <span className="challenge-box__title">
                    <Trophy size={15} aria-hidden="true" /> Challenge
                  </span>
                  <span className="challenge-box__hint">Optional twist, separate from Oath. Adds a score bonus.</span>
                </div>
                <div className="challenge-picks">
                  <button
                    type="button"
                    className={`challenge-pick ${challengeId === '' ? 'is-selected' : ''}`}
                    onClick={() => pickChallenge('')}
                    aria-pressed={challengeId === ''}
                  >
                    None
                  </button>
                  {CHALLENGES.map((challenge) => (
                    <button
                      key={challenge.id}
                      type="button"
                      className={`challenge-pick ${challengeId === challenge.id ? 'is-selected' : ''}`}
                      onClick={() => pickChallenge(challenge.id)}
                      aria-pressed={challengeId === challenge.id}
                      title={`${challenge.description} (${challenge.bonusLabel})`}
                    >
                      {challenge.name}
                    </button>
                  ))}
                </div>
                {selectedChallenge ? (
                  <p className="challenge-summary">
                    <strong>{selectedChallenge.name}</strong> — {selectedChallenge.description}{' '}
                    <span className="challenge-bonus">{selectedChallenge.bonusLabel}</span>
                    {monoElementChallenge ? (
                      <span className="challenge-summary__extra">
                        {' '}
                        Your party must share {selectedDef.element} with {selectedDef.name}.
                      </span>
                    ) : null}
                  </p>
                ) : (
                  <p className="challenge-summary challenge-summary--none">
                    Standard climb. Pick a challenge for a twist and a bonus score.
                  </p>
                )}
              </div>
            ) : null}

            {dailyActive ? (
              <div className="oath-box oath-box--daily" aria-label="Daily Spire Oath">
                <div className="oath-box__head">
                  <span className="oath-box__title">
                    <Crown size={15} aria-hidden="true" /> Daily Oath · {oathLabel(dailySetup.oath)}
                  </span>
                  <span className="oath-box__hint">Fixed for today's Daily Spire. Rules stack.</span>
                </div>
                <ul className="oath-rules">
                  {getActiveOathRules(dailySetup.oath).map((rule) => (
                    <li key={rule.rank}>
                      <strong>{rule.name}</strong> — {rule.description}
                    </li>
                  ))}
                </ul>
              </div>
            ) : unlockedOath >= 1 ? (
              <div className="oath-box" role="group" aria-label="Warden's Oath rank">
                <div className="oath-box__head">
                  <span className="oath-box__title">
                    <Crown size={15} aria-hidden="true" /> Warden's Oath
                  </span>
                  <span className="oath-box__hint">Optional harder rules. Each rank adds one rule.</span>
                </div>
                <div className="oath-picks">
                  {Array.from({ length: MAX_OATH + 1 }, (_, rank) => {
                    const locked = rank > unlockedOath;
                    const selected = rank === selectedOath && !locked;
                    const roman = oathRoman(rank);
                    const label =
                      rank === 0
                        ? 'No Oath'
                        : locked
                          ? `Oath ${roman}, locked. Win at Oath ${oathRoman(rank - 1)} to unlock.`
                          : `Oath ${roman}`;
                    return (
                      <button
                        key={rank}
                        type="button"
                        className={`oath-pick ${selected ? 'is-selected' : ''} ${locked ? 'is-locked' : ''}`}
                        onClick={() => pickOath(rank)}
                        disabled={locked}
                        aria-pressed={selected}
                        aria-label={label}
                        title={rank === 0 ? 'No extra rules' : locked ? `Win at Oath ${oathRoman(rank - 1)} to unlock` : `Oath ${roman}`}
                      >
                        {locked ? <Lock size={12} aria-hidden="true" /> : null}
                        {rank === 0 ? 'None' : roman}
                      </button>
                    );
                  })}
                </div>
                <div className="oath-summary" aria-live="polite">
                  {selectedOath === 0 ? (
                    <p className="oath-rules oath-rules--none">No extra rules — the standard climb.</p>
                  ) : (
                    <details className="oath-details" key={selectedOath}>
                      <summary>
                        <span className="oath-details__names">
                          {getActiveOathRules(selectedOath)
                            .map((rule) => rule.name)
                            .join(' · ')}
                        </span>
                        <span className="oath-details__toggle" aria-hidden="true">
                          Rules
                        </span>
                      </summary>
                      <ul className="oath-rules">
                        {getActiveOathRules(selectedOath).map((rule) => (
                          <li key={rule.rank}>
                            <strong>{rule.name}</strong> — {rule.description}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              </div>
            ) : (
              <p className="oath-locked-note">
                <Crown size={14} aria-hidden="true" /> Defeat a Grove Warden to unlock Warden's Oath ranks.
              </p>
            )}

            <button
              type="button"
              className="btn btn-primary btn-lg btn-block title-start"
              onClick={handleStartClick}
              disabled={seedError}
            >
              {slotsFull ? <Flame size={19} aria-hidden="true" /> : <Swords size={19} aria-hidden="true" />}
              {dailyActive
                ? `${slotsFull ? 'Begin Daily with' : 'Start Daily with'} ${selectedDef.name}`
                : randomStarterChallenge
                  ? `${slotsFull ? 'Begin' : 'Start'} Wild Card run${assistSuffix}`
                  : selectedChallenge
                    ? `${slotsFull ? 'Begin' : 'Start'} ${selectedChallenge.name} with ${selectedDef.name}${assistSuffix}`
                    : slotsFull
                      ? `Begin new run with ${selectedDef.name}${assistSuffix}`
                      : `Start with ${selectedDef.name}${assistSuffix}`}
            </button>
            <div className="title-gauntlet" aria-label="Warden Gauntlet">
              <div className="title-gauntlet__head">
                <span className="title-gauntlet__icon" aria-hidden="true">
                  <Crown size={16} />
                </span>
                <div>
                  <strong>Warden Gauntlet</strong>
                  <span>Three Grove Wardens in a row</span>
                </div>
              </div>
              <p className="title-gauntlet__desc">
                Fight all three Wardens back to back with {selectedDef.name} and two wild companions. A small reward comes
                between rounds. Uses your chosen starter, deck and seed; Oath, challenge, assists and Daily do not apply.
              </p>
              {(meta.gauntletBestScore ?? 0) > 0 || meta.gauntletBestTimeMs !== undefined ? (
                <p className="title-gauntlet__bests">
                  Best score <strong>{(meta.gauntletBestScore ?? 0).toLocaleString('en-US')}</strong>
                  {meta.gauntletBestTimeMs !== undefined ? (
                    <>
                      {' '}
                      · Best clear <strong>{formatGauntletTime(meta.gauntletBestTimeMs)}</strong>
                    </>
                  ) : null}
                </p>
              ) : (
                <p className="title-gauntlet__bests title-gauntlet__bests--none">
                  No gauntlet clear yet. Set your first local best.
                </p>
              )}
              <button
                type="button"
                className="btn btn-ghost btn-block title-gauntlet__btn"
                onClick={handleGauntletClick}
                disabled={dailyActive || seedError}
                title={
                  dailyActive
                    ? 'Turn off Daily to start a Warden Gauntlet'
                    : 'Fight all three Grove Wardens in a row'
                }
              >
                <Crown size={17} aria-hidden="true" /> Start Warden Gauntlet
              </button>
              {dailyActive ? <p className="title-gauntlet__hint">Turn off Daily to start a Gauntlet.</p> : null}
            </div>
            {savedRuns.length > 0 && !slotsFull ? (
              <p className="title-slots__note title-start-note">
                Starts in a free climb slot. Your {savedRuns.length} saved climb{savedRuns.length === 1 ? '' : 's'} will be
                kept.
              </p>
            ) : null}

            {voltfinLocked ? (
              <p className="title-unlock-note">
                <Crown size={14} aria-hidden="true" />
                Voltfin, the Static Minnow, unlocks when you defeat a Grove Warden.
              </p>
            ) : (
              <p className="title-unlock-note is-unlocked">
                <Check size={14} aria-hidden="true" />
                Voltfin is unlocked. All four starters are ready for the climb.
              </p>
            )}
          </div>
        </section>
      </main>

      <footer className="title-meta">
        <div className="title-meta__stats">
          <div>
            <span>Best score</span>
            <strong>{meta.bestScore.toLocaleString()}</strong>
          </div>
          <div>
            <span>Expeditions won</span>
            <strong>
              {meta.runsWon} <small>/ {meta.runsPlayed}</small>
            </strong>
          </div>
          <div>
            <span>Deepest floor</span>
            <strong>{meta.highestFloor}</strong>
          </div>
          <div>
            <span>Wildkin caught</span>
            <strong>{meta.totalCaught}</strong>
          </div>
        </div>
        <div className="title-meta__links">
          <p className="title-meta__note">
            <Check size={13} aria-hidden="true" /> Saves automatically on this device. Press <strong>Install</strong> to
            play offline.
          </p>
          {settings ? (
            <span className="title-meta__settings">
              Speed: {settings.battleSpeed === 'normal' ? 'Normal' : settings.battleSpeed === 'fast' ? 'Fast' : 'Instant'}
              {settings.largeText ? ' · Large text' : ''}
              {settings.reducedMotion ? ' · Reduced motion' : ''}
            </span>
          ) : null}
          {onReplayTutorial ? (
            <button
              type="button"
              className="title-tutorial-link"
              onClick={() => {
                sfx.play('click');
                onReplayTutorial();
              }}
            >
              <BookOpen size={13} aria-hidden="true" /> Replay tutorial
            </button>
          ) : null}
        </div>
      </footer>

      {starterCardsOpen ? (
        <Modal
          title={
            activeLoadoutId === 'alternate'
              ? `${selectedDef.name} · ${activeLoadout.name} opening deck`
              : `${selectedDef.name} · opening deck`
          }
          onClose={() => setStarterCardsOpen(false)}
          className="modal-panel--starter-cards"
        >
          <div className="starter-cards starter-cards--modal">
            <div className="starter-cards__group">
              <div className="starter-cards__group-label">
                Opening deck{' '}
                <span>
                  {activeLoadoutId === 'alternate' ? `${activeLoadout.name} · ` : ''}
                  {starterDeckTotal} cards
                </span>
              </div>
              <ul className="starter-deck-list">
                {starterDeckGroups.map(({ cardId, copies }) => {
                  const card = CARD_DEFS[cardId];
                  if (!card) return null;
                  const stats = getCardStats(card, false);
                  return (
                    <li className="starter-deck-row" key={cardId}>
                      <span className="starter-deck-row__name">
                        {stats.name}
                        {copies > 1 ? ` ×${copies}` : ''}
                      </span>
                      <span className="starter-deck-row__cost">{stats.cost} Energy</span>
                      <span className="starter-deck-row__text">
                        <KeywordText text={stats.text} />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="starter-cards__group">
              <div className="starter-cards__group-label">
                Signature cards <span>{selectedDef.signatureCards.length} cards</span>
              </div>
              <div className="starter-sig-grid">
                {selectedDef.signatureCards.map((cardId) => {
                  if (!CARD_DEFS[cardId]) return null;
                  return (
                    <div className="starter-sig-grid__item" key={cardId}>
                      <CardView cardId={cardId} />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Modal>
      ) : null}

      {confirmGauntlet && slotsFull && selectedRun && savedDef ? (
        <Modal
          title="All climb slots are full"
          onClose={() => setConfirmGauntlet(false)}
          narrow
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmGauntlet(false)}>
                Keep my climbs
              </button>
              <button type="button" className="btn btn-primary" onClick={confirmGauntletRun}>
                Replace climb &amp; start gauntlet
              </button>
            </>
          }
        >
          <p className="confirm-copy">
            All {MAX_RUN_SLOTS} climb slots are full. Starting a Warden Gauntlet with <strong>{selectedDef.name}</strong>{' '}
            will replace your selected climb with <strong>{savedDef.name}</strong> on {savedPlaceLabel}. Normal Spire
            records, unlocks and caught wildkin stay saved.
          </p>
          <p className="confirm-copy confirm-copy__options">
            Warden Gauntlet: <strong>{selectedDef.name}</strong> · {activeLoadout.name} deck · seed{' '}
            <strong>{parsedSeed !== null ? formatSeed(parsedSeed) : 'random'}</strong>.
          </p>
        </Modal>
      ) : null}

      {confirmNew && slotsFull && selectedRun && savedDef ? (
        <Modal
          title="All climb slots are full"
          onClose={() => setConfirmNew(false)}
          narrow
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmNew(false)}>
                Keep my climbs
              </button>
              <button type="button" className="btn btn-primary" onClick={confirmNewRun}>
                Replace climb &amp; start
              </button>
            </>
          }
        >
          <p className="confirm-copy">
            All {MAX_RUN_SLOTS} climb slots are full. Starting a new run with <strong>{selectedDef.name}</strong> will
            replace your selected climb with <strong>{savedDef.name}</strong> on {savedPlaceLabel}. Pick another slot on
            the title screen first to replace a different climb. Your best scores, unlocked starters and caught count stay
            saved.
          </p>
          <p className="confirm-copy confirm-copy__options">
            New climb: <strong>{seedSummary}</strong>
            {selectedOath > 0 ? (
              <>
                {' '}
                at <strong>{oathLabel(selectedOath)}</strong>
              </>
            ) : null}
            {selectedChallenge ? (
              <>
                {' '}
                with challenge <strong>{selectedChallenge.name}</strong> ({selectedChallenge.bonusLabel})
              </>
            ) : null}
            .
          </p>
        </Modal>
      ) : null}

      {pendingArchiveEntry ? (
        <Modal
          title="Start Daily archive practice?"
          onClose={() => setPendingArchiveEntry(null)}
          narrow
          className="archive-confirm"
          footer={
            <>
              <button
                type="button"
                className="btn btn-ghost archive-confirm-cancel"
                onClick={() => setPendingArchiveEntry(null)}
              >
                Cancel
              </button>
              <button type="button" className="btn btn-primary archive-confirm-yes" onClick={confirmArchiveRun}>
                Replace climb &amp; play archive
              </button>
            </>
          }
        >
          <p className="confirm-copy">
            All {MAX_RUN_SLOTS} climb slots are full. Playing the Daily archive for{' '}
            <strong>{pendingArchiveEntry.date}</strong> will replace your selected climb
            {selectedRun && savedDef ? (
              <>
                {' '}
                with <strong>{savedDef.name}</strong> on {savedPlaceLabel}
              </>
            ) : null}
            . Archive runs are unscored practice and never touch streaks, records or Daily attempts.
          </p>
          <p className="confirm-copy confirm-copy__options">
            Archive setup: <strong>{MONSTERS[pendingArchiveEntry.setup.starterId]?.name ?? pendingArchiveEntry.setup.starterId}</strong>{' '}
            · <strong>{oathLabel(pendingArchiveEntry.setup.oath)}</strong> · {pendingArchiveEntry.setup.rule.name}. Seed{' '}
            {formatSeed(pendingArchiveEntry.setup.seed)}.
          </p>
        </Modal>
      ) : null}

      {confirmDeleteRun ? (
        <Modal
          title="Abandon saved climb?"
          onClose={() => setConfirmDeleteId(null)}
          narrow
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmDeleteId(null)}>
                Keep climb
              </button>
              <button type="button" className="btn btn-danger" onClick={confirmDeleteSlot}>
                Abandon climb
              </button>
            </>
          }
        >
          <p className="confirm-copy">
            Your saved climb with{' '}
            <strong>{getMonsterDef(confirmDeleteRun.starterId).name}</strong> on {savedPlaceLabelFor(confirmDeleteRun)}{' '}
            will be removed from its slot and <strong>will not be scored</strong>. Your other climbs, unlocked starters,
            best scores and records stay safe.
          </p>
        </Modal>
      ) : null}
    </div>
  );
}

export default TitleScreen;
