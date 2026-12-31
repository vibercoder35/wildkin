import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowRight,
  ChevronRight,
  Dumbbell,
  Eye,
  Flame,
  Keyboard,
  Layers,
  PawPrint,
  Play,
  RotateCcw,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import { sfx, type SfxName } from '../audio/sound';
import { ArenaBackdrop } from '../art/ArenaBackdrop';
import { ElementIcon } from '../art/ElementIcon';
import { MonsterArt } from '../art/MonsterArt';
import { BattleAnnouncer } from './BattleAnnouncer';
import { BattleLogModal } from './BattleLogModal';
import { CatchBurst } from './CatchBurst';
import { BattlePileModal, type BattlePileKind } from './BattlePileModal';
import {
  enqueueAnnouncement,
  formatCombatEvents,
  formatTurnEnd,
  formatTurnStart,
  joinAnnouncements,
  takeAnnouncementBatch,
} from '../game/a11y';
import { CardView } from './CardView';
import { HpBar, type HpBarMark } from './HpBar';
import { KeywordText, keywordHelpSuffix, keywordTipsIn } from './KeywordText';
import { Modal } from './Modal';
import { RunHud } from './RunHud';
import { ScoutModal } from './ScoutModal';
import { StatusChips } from './StatusChips';
import { Tip } from './Tip';
import {
  canPlayCardInstance,
  findCaptureCardIndex,
  findNextLivingUid,
  getActiveMonster,
} from '../game/combat';
import { previewCardPlay, previewIncomingDamage, type CardPlayPreview } from '../game/preview';
import {
  canCaptureEnemy,
  emptyStatus,
  ELEMENT_INFO,
  getCaptureThresholdHp,
  getEnemyIntent,
  getMonsterDef,
  getTargetEnemy,
  getUpcomingEnemyIntents,
} from '../game/rules';
import { getCardDef, getCardStats, getEffectiveCardCost } from '../game/rules';
import { getFoeTrait } from '../game/foeTraits';
import { getSpeciesPerk } from '../game/speciesPerks';
import { oathWardenEnrageThreshold } from '../game/oath';
import { getRequestDef, getRequestOwnerName, getRequestProgressText } from '../game/requests';
import type { GameActions, GameResult } from '../game/useGame';
import type { CardInstance, CombatEvent, GameSettings, MonsterInstance, RunState } from '../game/types';
import '../styles/battle-extras.css';
import '../styles/species-perks.css';

export interface BattleScreenProps {
  run: RunState;
  /** Player settings; controls battle animation speed. */
  settings?: GameSettings;
  actions: GameActions;
  muted: boolean;
  onMute: () => void;
  onDeck: () => void;
  onBag: () => void;
  onMenu: () => void;
  modalOpen: boolean;
}

interface FloatFx {
  id: number;
  text: string;
  tone: string;
  slot: number;
  delay: number;
}

interface BannerFx {
  id: number;
  text: string;
  tone: 'super' | 'weak' | 'enemy' | 'enrage' | 'info';
}

interface SelectionHint {
  text: string;
  tone: 'error' | 'info';
}

const FLOAT_DX = [0, 52, -50, 84, -82];
const FLOAT_TOP = [34, 22, 46, 38, 56];

function useViewportSize(): { vw: number; vh: number } {
  const read = () => ({
    vw: typeof window === 'undefined' ? 390 : window.innerWidth,
    vh: typeof window === 'undefined' ? 844 : window.innerHeight,
  });
  const [size, setSize] = useState(read);
  useEffect(() => {
    const onResize = () => setSize(read());
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);
  return size;
}

function unplayableReason(run: RunState, inst: CardInstance): string {
  const b = run.battle;
  if (!b) return 'No battle in progress.';
  const def = getCardDef(inst.cardId);
  const stats = getCardStats(def, inst.upgraded, inst.upgradePath);
  const cost = getEffectiveCardCost(run, b, def, inst.upgraded, inst.upgradePath);
  if (cost > b.energy) return `Needs ${cost} Energy — you have ${b.energy}.`;
  if (stats.effects.capture) {
    const target = getTargetEnemy(b);
    if (target.kind !== 'wild') return 'Trainer partners and wardens cannot be caught.';
    return 'Too healthy — weaken it below 30% HP first.';
  }
  return 'Cannot play this right now.';
}

function formatStatusName(status: string): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

/** Compact live result preview shown under the selected card's rules text. */
function CardResultPreview({ preview }: { preview: CardPlayPreview }) {
  const statusChips: Array<{ label: string; tone: string }> = [];
  if (preview.applyEnemy) {
    if (preview.applyEnemy.burn) statusChips.push({ label: `Apply ${preview.applyEnemy.burn} Burn`, tone: 'debuff' });
    if (preview.applyEnemy.weak) statusChips.push({ label: `Apply ${preview.applyEnemy.weak} Weak`, tone: 'debuff' });
    if (preview.applyEnemy.vulnerable) {
      statusChips.push({ label: `Apply ${preview.applyEnemy.vulnerable} Vulnerable`, tone: 'debuff' });
    }
  }
  if (preview.applySelf) {
    if (preview.applySelf.strength) statusChips.push({ label: `Gain ${preview.applySelf.strength} Strength`, tone: 'buff' });
    if (preview.applySelf.burn) statusChips.push({ label: `Gain ${preview.applySelf.burn} Burn`, tone: 'debuff' });
    if (preview.applySelf.weak) statusChips.push({ label: `Gain ${preview.applySelf.weak} Weak`, tone: 'debuff' });
    if (preview.applySelf.vulnerable) {
      statusChips.push({ label: `Gain ${preview.applySelf.vulnerable} Vulnerable`, tone: 'debuff' });
    }
  }

  const hasDamage = preview.totalDamage !== undefined;
  const statusOnly = !hasDamage && !preview.block && preview.heal === undefined && preview.capture === undefined;
  const bonusMods = preview.statusBonuses.filter(
    (mod) =>
      mod !== 'Super effective ×1.5' &&
      mod !== 'Resisted ×0.75' &&
      mod !== 'Same type ×1.25' &&
      mod !== 'Off type ×0.8',
  );

  return (
    <div
      className="dock-preview"
      role="group"
      aria-label={`Play result: ${preview.lines.join('. ')}`}
      title={preview.statusBonuses.length > 0 ? preview.statusBonuses.join(' · ') : undefined}
    >
      <div className="dock-preview__chips">
        {preview.lethal && hasDamage ? <span className="dock-pv dock-pv--lethal">Lethal</span> : null}
        {preview.effectiveness === 'super' ? <span className="dock-pv dock-pv--super">Super effective ×1.5</span> : null}
        {preview.effectiveness === 'resisted' ? <span className="dock-pv dock-pv--resisted">Resisted ×0.75</span> : null}
        {preview.typeMatch === 'same' ? <span className="dock-pv dock-pv--same">Same type ×1.25</span> : null}
        {preview.typeMatch === 'off' ? <span className="dock-pv dock-pv--off">Off type ×0.8</span> : null}
        {hasDamage ? (
          <span className="dock-pv dock-pv--damage">
            {preview.hits && preview.hits > 1
              ? `${preview.damagePerHit} × ${preview.hits} = ${preview.totalDamage} dmg`
              : `${preview.totalDamage} dmg`}
            {preview.blocked ? ` · ${preview.hpDamage} HP after Block` : ''}
          </span>
        ) : null}
        {preview.allEnemies && preview.aoeTargets && preview.aoeTargets.length > 1 ? (
          <span className="dock-pv dock-pv--damage">Hits {preview.aoeTargets.length} enemies</span>
        ) : null}
        {preview.detonateDamage ? (
          <span className="dock-pv dock-pv--damage">Detonate +{preview.detonateDamage} dmg</span>
        ) : null}
        {preview.doubledStatus ? (
          <span className="dock-pv dock-pv--debuff">
            Double {preview.doubledStatus.status}: {preview.doubledStatus.from} → {preview.doubledStatus.to}
          </span>
        ) : null}
        {preview.block ? (
          <span className="dock-pv dock-pv--block">
            +{preview.block} Block
            {preview.switchTo && preview.blockRecipient ? ` (${preview.blockRecipient})` : ''}
          </span>
        ) : null}
        {preview.heal !== undefined ? (
          <span className={`dock-pv dock-pv--heal ${preview.heal === 0 ? 'is-muted' : ''}`}>
            {preview.heal > 0 ? `Heal ${preview.heal} HP` : 'Heal 0 (full HP)'}
          </span>
        ) : null}
        {preview.energyGain ? <span className="dock-pv dock-pv--energy">+{preview.energyGain} Energy</span> : null}
        {preview.draw !== undefined ? (
          <span className={`dock-pv dock-pv--draw ${preview.draw === 0 ? 'is-muted' : ''}`}>
            {preview.draw > 0 ? `Draw ${preview.draw}` : 'No cards to draw'}
          </span>
        ) : null}
        {preview.loseHp !== undefined ? (
          <span className={`dock-pv dock-pv--self ${preview.loseHp === 0 ? 'is-muted' : ''}`}>
            {preview.loseHp > 0 ? `Lose ${preview.loseHp} HP` : 'Lose 0 HP'}
          </span>
        ) : null}
        {preview.switchTo ? <span className="dock-pv dock-pv--switch">Switch → {preview.switchTo.name}</span> : null}
        {preview.capture ? (
          <span
            className={`dock-pv ${
              preview.capture.canCatch ? 'dock-pv--catch' : 'dock-pv--muted'
            }`}
          >
            {preview.capture.canCatch
              ? `Catch! → ${preview.capture.destination === 'party' ? 'party' : 'reserve'}`
              : preview.capture.wild
                ? `Catch at ${preview.capture.thresholdHp} HP or less`
                : 'Cannot be caught'}
          </span>
        ) : null}
        {statusChips.map((chip) => (
          <span key={chip.label} className={`dock-pv dock-pv--${chip.tone}`}>
            {chip.label}
          </span>
        ))}
        {statusOnly && statusChips.length === 0 ? <span className="dock-pv">{preview.lines[0]}</span> : null}
      </div>
      {bonusMods.length > 0 ? <p className="dock-preview__mods">{bonusMods.join(' · ')}</p> : null}
    </div>
  );
}

export function BattleScreen({ run, actions, muted, onMute, onDeck, onBag, onMenu, modalOpen, settings }: BattleScreenProps) {
  const battle = run.battle;
  const { vw, vh } = useViewportSize();
  const battleSpeed = settings?.battleSpeed ?? 'normal';
  const speedScale = battleSpeed === 'instant' ? 0 : battleSpeed === 'fast' ? 0.45 : 1;
  const enemyTurnDelay = battleSpeed === 'instant' ? 0 : battleSpeed === 'fast' ? 300 : 900;
  const actionsRef = useRef(actions);
  actionsRef.current = actions;
  const runRef = useRef(run);
  runRef.current = run;
  const battleRef = useRef(battle);
  battleRef.current = battle;
  const announcedTurnRef = useRef<string | null>(null);

  const [announcement, setAnnouncement] = useState<{ message: string; nonce: number }>({ message: '', nonce: 0 });
  const announcementQueueRef = useRef<string[]>([]);
  const announceTimerRef = useRef<number | null>(null);
  const flushAnnouncementsRef = useRef<() => void>(() => {});
  // Short batching window keeps enemy-turn events and the next turn start in one ordered update.
  const ANNOUNCE_BATCH_MS = 80;
  const ANNOUNCE_NEXT_BATCH_MS = 1200;
  const flushAnnouncements = useCallback(() => {
    announceTimerRef.current = null;
    if (announcementQueueRef.current.length === 0) return;
    const batch = takeAnnouncementBatch(announcementQueueRef.current);
    announcementQueueRef.current = batch.remaining;
    if (batch.message) {
      setAnnouncement((prev) => ({ message: batch.message, nonce: prev.nonce + 1 }));
    }
    if (announcementQueueRef.current.length > 0) {
      announceTimerRef.current = window.setTimeout(() => flushAnnouncementsRef.current(), ANNOUNCE_NEXT_BATCH_MS);
    }
  }, []);
  flushAnnouncementsRef.current = flushAnnouncements;
  const announceMessage = useCallback((message: string) => {
    const next = enqueueAnnouncement(announcementQueueRef.current, message);
    if (next.length === announcementQueueRef.current.length) return;
    announcementQueueRef.current = next;
    if (announceTimerRef.current === null) {
      announceTimerRef.current = window.setTimeout(() => flushAnnouncementsRef.current(), ANNOUNCE_BATCH_MS);
    }
  }, []);

  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [floats, setFloats] = useState<{ enemy: FloatFx[]; player: FloatFx[] }>({ enemy: [], player: [] });
  const [enemyHit, setEnemyHit] = useState(false);
  const [playerHit, setPlayerHit] = useState(false);
  const [playerAttack, setPlayerAttack] = useState(false);
  const [enemyAttack, setEnemyAttack] = useState(false);
  const [captured, setCaptured] = useState(false);
  const [bossIntro, setBossIntro] = useState(false);
  const [shake, setShake] = useState(false);
  const [banner, setBanner] = useState<BannerFx | null>(null);
  const [hint, setHint] = useState<SelectionHint | null>(null);
  const [pileOpen, setPileOpen] = useState<BattlePileKind | null>(null);
  const [scoutOpen, setScoutOpen] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [traitOpen, setTraitOpen] = useState(false);
  const localModalOpen = pileOpen !== null || scoutOpen || keysOpen || logOpen;

  const timersRef = useRef<number[]>([]);
  const floatIdRef = useRef(0);
  const bannerIdRef = useRef(0);

  const schedule = useCallback(
    (fn: () => void, ms: number) => {
      // Normal: full animation time. Fast: about half. Instant: no waits, but keep
      // result previews readable long enough to notice.
      const delay =
        speedScale === 0
          ? ms >= 1800
            ? 550
            : ms >= 1000
              ? 850
              : 0
          : Math.max(120, Math.round(ms * speedScale));
      const timer = window.setTimeout(fn, delay);
      timersRef.current.push(timer);
    },
    [speedScale],
  );

  useEffect(() => {
    return () => {
      for (const timer of timersRef.current) window.clearTimeout(timer);
      timersRef.current = [];
      if (announceTimerRef.current !== null) window.clearTimeout(announceTimerRef.current);
      announceTimerRef.current = null;
      announcementQueueRef.current = [];
    };
  }, []);

  const showHint = useCallback(
    (text: string, tone: SelectionHint['tone'] = 'error') => {
      setHint({ text, tone });
      schedule(() => setHint((prev) => (prev?.text === text ? null : prev)), 2400);
    },
    [schedule],
  );

  /* ---- Process combat events into sounds, floats, banners and hit shakes ---- */
  const processEvents = useCallback(
    (events: CombatEvent[], options?: { energyAfter?: number; prefix?: string; runAfter?: RunState | null }) => {
      if (!events || events.length === 0) {
        if (options?.prefix) announceMessage(options.prefix);
        return;
      }
      const createdEnemy: FloatFx[] = [];
      const createdPlayer: FloatFx[] = [];
      let enemySlot = 0;
      let playerSlot = 0;
      const sounds = new Set<SfxName>();

      let superBanner = false;
      let weakBanner = false;
      let enrageName: string | null = null;
      let enemyMoveText: string | null = null;
      let switchName: string | null = null;
      let faintName: string | null = null;
      let enemyAttackLanded = false;
      let enemyDamaged = false;
      let playerAttacked = false;
      let enemyAttacked = false;
      let capturedNow = false;

      const addFloat = (target: 'enemy' | 'player', text: string, tone: string) => {
        const idx = target === 'enemy' ? enemySlot++ : playerSlot++;
        const fx: FloatFx = {
          id: (floatIdRef.current += 1),
          text,
          tone,
          slot: idx,
          delay: idx * 115,
        };
        if (target === 'enemy') createdEnemy.push(fx);
        else createdPlayer.push(fx);
      };

      for (const ev of events) {
        switch (ev.type) {
          case 'damage': {
            const attack = ev.source === 'attack';
            if (ev.effectiveness === 'super' && attack) superBanner = true;
            if (ev.effectiveness === 'resisted' && attack) weakBanner = true;
            if (ev.amount > 0) {
              const tone = ev.source === 'burn' ? 'burn' : ev.source === 'self' ? 'self' : ev.effectiveness === 'super' ? 'super' : ev.effectiveness === 'resisted' ? 'weak' : 'damage';
              addFloat(ev.target, `-${ev.amount}`, tone);
              if (ev.source === 'burn') sounds.add('burn');
              else if (attack) {
                if (ev.effectiveness === 'super') sounds.add('super');
                else if (ev.effectiveness === 'resisted') sounds.add('weak');
                else sounds.add('hit');
              } else sounds.add('hit');
            }
            if (ev.blocked > 0) {
              addFloat(ev.target, `Blocked ${ev.blocked}`, 'block');
              sounds.add('block');
            }
            if (attack && ev.target === 'player') {
              enemyAttackLanded = true;
              enemyAttacked = true;
              if (ev.amount > 0) setPlayerHit(true);
              if (ev.amount > 0 || ev.blocked > 0) setShake(true);
            }
            if (attack && ev.target === 'enemy') {
              playerAttacked = true;
            }
            if (ev.target === 'enemy' && ev.amount > 0) {
              enemyDamaged = true;
            }
            break;
          }
          case 'block': {
            addFloat(ev.target, `+${ev.amount} Block`, 'block');
            sounds.add('block');
            break;
          }
          case 'heal': {
            addFloat(ev.target, `+${ev.amount} HP`, 'heal');
            sounds.add('heal');
            break;
          }
          case 'status': {
            const label = formatStatusName(ev.status);
            if (ev.status === 'strength') {
              addFloat(ev.target, `+${ev.amount} Strength`, 'buff');
              sounds.add('buff');
            } else if (ev.target === 'enemy') {
              addFloat('enemy', `+${ev.amount} ${label}`, 'status');
              sounds.add('debuff');
            } else {
              addFloat('player', `${label} +${ev.amount}`, 'status');
              sounds.add('debuff');
            }
            break;
          }
          case 'energy': {
            if (ev.amount > 0) {
              addFloat('player', `+${ev.amount} Energy`, 'energy');
              sounds.add('buff');
            }
            break;
          }
          case 'draw':
            sounds.add('draw');
            break;
          case 'switch': {
            switchName = ev.toName;
            sounds.add('switch');
            break;
          }
          case 'faint': {
            faintName = ev.name;
            sounds.add('debuff');
            break;
          }
          case 'enemyMove': {
            enemyMoveText = `${ev.monsterName} uses ${ev.moveName}`;
            break;
          }
          case 'enrage': {
            enrageName = ev.name;
            sounds.add('buff');
            break;
          }
          case 'capture': {
            capturedNow = true;
            sounds.add('capture');
            break;
          }
          case 'relic': {
            sounds.add('relic');
            break;
          }
          case 'exhaust': {
            addFloat('player', 'Exhausted', 'status');
            break;
          }
          default:
            break;
        }
      }

      if (createdEnemy.length > 0 || createdPlayer.length > 0) {
        setFloats((prev) => ({
          enemy: [...prev.enemy, ...createdEnemy].slice(-12),
          player: [...prev.player, ...createdPlayer].slice(-12),
        }));
        const ids = new Set([...createdEnemy, ...createdPlayer].map((f) => f.id));
        schedule(() => {
          setFloats((prev) => ({
            enemy: prev.enemy.filter((f) => !ids.has(f.id)),
            player: prev.player.filter((f) => !ids.has(f.id)),
          }));
        }, 1900);
      }

      if (enemyDamaged) {
        setEnemyHit(true);
        schedule(() => setEnemyHit(false), 380);
      }
      if (playerAttacked) {
        setPlayerAttack(true);
        schedule(() => setPlayerAttack(false), 380);
      }
      if (enemyAttacked) {
        setEnemyAttack(true);
        schedule(() => setEnemyAttack(false), 380);
      }
      if (capturedNow) {
        setCaptured(true);
        schedule(() => setCaptured(false), 900);
      }
      if (enemyAttackLanded) {
        schedule(() => {
          setPlayerHit(false);
          setShake(false);
        }, 420);
      }
      // Fallback clears in case setPlayerHit/setShake were triggered in this same pass.
      if (createdPlayer.length > 0) {
        schedule(() => setPlayerHit(false), 420);
      }
      if (enemyAttackLanded) {
        schedule(() => setShake(false), 420);
      }

      /* ---- Banner (one per action, highest priority first) ---- */
      let nextBanner: Omit<BannerFx, 'id'> | null = null;
      if (superBanner) nextBanner = { text: 'Super effective!', tone: 'super' };
      else if (enrageName) nextBanner = { text: `${enrageName} is enraged! +2 Strength`, tone: 'enrage' };
      else if (faintName) nextBanner = { text: `${faintName} fainted!`, tone: 'enemy' };
      else if (enemyMoveText) nextBanner = { text: enemyMoveText, tone: 'enemy' };
      else if (weakBanner) nextBanner = { text: 'Resisted…', tone: 'weak' };
      else if (switchName) nextBanner = { text: `${switchName} steps in!`, tone: 'info' };

      if (nextBanner) {
        const id = (bannerIdRef.current += 1);
        setBanner({ id, ...nextBanner });
        schedule(() => setBanner((prev) => (prev && prev.id === id ? null : prev)), 1250);
      }

      /* ---- Play sounds after computing them so priority is deterministic ---- */
      sounds.forEach((name) => sfx.play(name));

      /* ---- Screen-reader narration for this batch ---- */
      const latestRun = options?.runAfter ?? runRef.current;
      const latestBattle = latestRun?.battle ?? battleRef.current;
      const activeMember = latestBattle
        ? latestRun.party.find((member) => member.uid === latestBattle.activeUid)
        : undefined;
      const playerName = activeMember ? getMonsterDef(activeMember.speciesId).name : undefined;
      const enemyName = latestBattle ? getMonsterDef(getTargetEnemy(latestBattle).speciesId).name : undefined;
      const eventText = formatCombatEvents(events, {
        playerName,
        enemyName,
        energyAfter: options?.energyAfter,
      });
      announceMessage(joinAnnouncements([options?.prefix, eventText]));
    },
    [schedule, announceMessage],
  );

  const bossIntroKey = battle && battle.kind === 'boss' && battle.turn === 1 ? `${run.id}:${battle.nodeId}` : null;

  /* ---- Boss entrance plays once when a Warden battle opens ---- */
  useEffect(() => {
    if (!bossIntroKey) return;
    setBossIntro(true);
    const timer = window.setTimeout(() => setBossIntro(false), 1200);
    return () => window.clearTimeout(timer);
  }, [bossIntroKey]);

  /* ---- Enemy turn auto-resolve (also resumes after a reload) ---- */
  const phase = battle?.phase;
  const turn = battle?.turn;
  useEffect(() => {
    // Wait for any open app or battle modal (deck, bag, menu, piles, scout, keys) before the enemy acts.
    if (phase !== 'enemy' || modalOpen || localModalOpen) return;
    const timer = window.setTimeout(() => {
      const res = actionsRef.current.resolveEnemyTurn();
      processEvents(res.events, { energyAfter: res.run?.battle?.energy, runAfter: res.run });
    }, enemyTurnDelay);
    return () => window.clearTimeout(timer);
  }, [phase, turn, modalOpen, localModalOpen, processEvents, enemyTurnDelay]);

  const activeMonster = getActiveMonster(run);
  const enemyDef = battle ? getMonsterDef(getTargetEnemy(battle).speciesId) : null;

  const fanStyle = useMemo(() => {
    const n = battle?.hand.length ?? 0;
    const compact = vw < 700 || vh < 560;
    // Portrait phones cap the hand width. Short heights (the same max-height: 860px
    // range as the compact portrait CSS) also cap the card size so the hand fan
    // leaves room for the enemy intent stack and player row.
    const heightCap = vh <= 860 ? vh * 0.145 : 124;
    const cardW = vh < 560
      ? Math.max(76, Math.min(92, Math.round(vh * 0.225)))
      : compact
        ? Math.max(90, Math.min(124, Math.round(Math.min(vw * 0.3, heightCap))))
        : vh < 660
          ? 128
          : vw < 1020
            ? 142
            : vh < 730
              ? 144
              : vw < 1280
                ? 156
                : vw < 1500
                  ? 166
                  : 180;
    const reserve = compact ? (vh < 560 ? 62 : 74) : 210;
    const fanMax = Math.min(vw - reserve, 880);
    const rawOverlap = n <= 1 ? 0 : 1 - (fanMax - cardW) / ((n - 1) * Math.max(1, cardW));
    const overlap = Math.max(0.1, Math.min(0.8, rawOverlap));
    return {
      '--hand-w': `${cardW}px`,
      '--hand-overlap': String(overlap),
    } as CSSProperties;
  }, [battle?.hand.length, vw, vh]);

  /* ---- Clear a selection that left the hand ---- */
  useEffect(() => {
    if (selectedUid && battle && !battle.hand.some((c) => c.uid === selectedUid)) {
      setSelectedUid(null);
    }
  }, [battle, selectedUid]);

  /* ---- Close the habit rule when a different enemy appears ---- */
  const enemySpeciesKey = battle
    ? `${getTargetEnemy(battle).speciesId}:${getTargetEnemy(battle).extraTraitSpeciesId ?? ''}`
    : undefined;
  useEffect(() => {
    setTraitOpen(false);
  }, [enemySpeciesKey]);

  /* ---- K or ? closes the keys legend while it is open ---- */
  useEffect(() => {
    if (!keysOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'k' || event.key === '?') {
        event.preventDefault();
        setKeysOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [keysOpen]);

  /* ---- Announce each new player turn once ---- */
  const turnAnnounceKey = battle ? `${run.id}:${run.summitLeg ?? 0}:${battle.nodeId ?? ''}:${battle.turn}` : null;
  useEffect(() => {
    if (!battle || !turnAnnounceKey || battle.phase !== 'player') return;
    if (announcedTurnRef.current === turnAnnounceKey) return;
    announcedTurnRef.current = turnAnnounceKey;
    const active = getActiveMonster(run);
    const target = getTargetEnemy(battle);
    const localActiveDef = active ? getMonsterDef(active.speciesId) : null;
    const enemyName = getMonsterDef(target.speciesId).name;
    const localStatus = active ? battle.partyStatus[active.uid] ?? emptyStatus() : emptyStatus();
    const intent = localActiveDef ? getEnemyIntent(target, localActiveDef, localStatus) : null;
    announceMessage(
      formatTurnStart(battle.turn, battle.energy, {
        playerName: localActiveDef?.name,
        enemyName,
        intentText: intent?.text,
      }),
    );
  }, [battle, run, turnAnnounceKey, announceMessage]);

  if (!battle || !activeMonster || !enemyDef) return null;

  const enemy = getTargetEnemy(battle);
  const isPack = battle.enemies.length > 1;
  const enemyInfo = ELEMENT_INFO[enemyDef.element];
  // Habits on the focused enemy: its own habit plus any second habit (Oath X), without duplicates.
  const enemyTraits = [getFoeTrait(enemy.speciesId), getFoeTrait(enemy.extraTraitSpeciesId)].filter(
    (trait, index, list): trait is NonNullable<typeof trait> =>
      Boolean(trait) && list.findIndex((other) => other?.name === trait?.name) === index,
  );
  const enemyTrait = enemyTraits[0] ?? null;
  const enrageThreshold = oathWardenEnrageThreshold(run.oath ?? 0);
  const enragePct = Math.round(enrageThreshold * 100);
  const activeDef = getMonsterDef(activeMonster.speciesId);
  const activeInfo = ELEMENT_INFO[activeDef.element];
  const activePerk = getSpeciesPerk(activeMonster.speciesId);
  const activeStatus = battle.partyStatus[activeMonster.uid] ?? emptyStatus();
  const intent = getEnemyIntent(enemy, activeDef, activeStatus);
  const upcomingIntents = getUpcomingEnemyIntents(enemy, activeDef, activeStatus, 2);
  const incoming = previewIncomingDamage(run);
  const isPlayerTurn = battle.phase === 'player';
  const catchable = canCaptureEnemy(enemy);
  const captureIndex = isPlayerTurn ? findCaptureCardIndex(run) : -1;
  const captureCard = captureIndex >= 0 ? battle.hand[captureIndex] : null;
  const captureCost = captureCard
    ? getEffectiveCardCost(run, battle, getCardDef(captureCard.cardId), captureCard.upgraded, captureCard.upgradePath)
    : 1;
  const thresholdHp = getCaptureThresholdHp(enemy.maxHp);
  const selectedIndex = selectedUid ? battle.hand.findIndex((c) => c.uid === selectedUid) : -1;
  const selectedInst = selectedIndex >= 0 ? battle.hand[selectedIndex] : null;
  const selectedDef = selectedInst ? getCardDef(selectedInst.cardId) : null;
  const selectedStats =
    selectedInst && selectedDef ? getCardStats(selectedDef, selectedInst.upgraded, selectedInst.upgradePath) : null;
  const selectedCost =
    selectedInst && selectedDef
      ? getEffectiveCardCost(run, battle, selectedDef, selectedInst.upgraded, selectedInst.upgradePath)
      : null;
  const selectedPlayable = selectedIndex >= 0 ? canPlayCardInstance(run, battle.hand[selectedIndex]) : false;
  const selectedReason = selectedInst && !selectedPlayable ? unplayableReason(run, selectedInst) : '';
  const selectedTips = selectedStats ? keywordTipsIn(selectedStats.text).slice(0, 2) : [];
  const selectedPreview = selectedInst ? previewCardPlay(run, selectedInst) : null;
  const activeRequest = run.requests?.active ?? null;
  const activeRequestDef = activeRequest ? getRequestDef(activeRequest.defId) : null;
  const enemyHpMarks: HpBarMark[] =
    enemy.kind === 'wild'
      ? [
          {
            percent: 30,
            label: 'Catch 30%',
            tone: 'catch',
            description: `Catch line at 30% HP (${thresholdHp} HP or less).`,
          },
        ]
      : enemy.kind === 'boss'
        ? [
            {
              percent: enragePct,
              label: `Enrage ${enragePct}% · +2 Strength`,
              tone: 'enrage',
              description:
                enemyTraits.length > 0
                  ? `At ${enragePct}% HP or less the Warden enrages once and gains +2 Strength. ${enemyTraits.length > 1 ? 'Habits' : 'Habit'}: ${enemyTraits.map((trait) => `${trait.name} — ${trait.short}`).join('; ')}`
                  : `At ${enragePct}% HP or less the Warden enrages once and gains +2 Strength.`,
            },
          ]
        : [];

  const arenaStyle = {
    '--arena': enemyInfo.color,
    '--arena-soft': enemyInfo.soft,
    '--arena-deep': enemyInfo.deep,
  } as CSSProperties;

  const kindLabel =
    enemy.kind === 'wild'
      ? 'Wild wildkin'
      : enemy.kind === 'elite'
        ? enemy.trainerName ?? 'Trainer Elite'
        : 'Grove Warden';

  /* ----------------------------- Handlers ---------------------------- */

  const attemptPlay = (index: number) => {
    const current = battleRef.current;
    if (!current || current.phase !== 'player') return;
    const inst = current.hand[index];
    if (!inst) return;
    if (!canPlayCardInstance({ ...run, battle: current }, inst)) {
      sfx.play('error');
      showHint(unplayableReason({ ...run, battle: current }, inst));
      return;
    }
    sfx.play('card');
    const res: GameResult = actionsRef.current.playCard(index);
    setSelectedUid(null);
    setHint(null);
    processEvents(res.events, { energyAfter: res.run?.battle?.energy, runAfter: res.run });
  };

  const handleCardClick = (index: number) => {
    const current = battleRef.current;
    if (!current || current.phase !== 'player') return;
    const inst = current.hand[index];
    if (!inst) return;
    if (selectedUid !== inst.uid) {
      setSelectedUid(inst.uid);
      setHint(null);
      sfx.play('select');
      return;
    }
    attemptPlay(index);
  };

  const handleSwitch = (target: MonsterInstance) => {
    const current = battleRef.current;
    if (!current || current.phase !== 'player') return;
    if (target.uid === current.activeUid || target.hp <= 0) return;
    if (current.energy < 1) {
      sfx.play('error');
      showHint('Swapping wildkin costs 1 Energy.');
      return;
    }
    const res = actionsRef.current.switchActive(target.uid);
    setSelectedUid(null);
    setHint(null);
    processEvents(res.events, { energyAfter: res.run?.battle?.energy, runAfter: res.run });
  };

  const handleCatch = () => {
    const current = battleRef.current;
    if (!current || current.phase !== 'player') return;
    const catchTarget = getTargetEnemy(current);
    if (catchTarget.kind !== 'wild') {
      sfx.play('error');
      showHint('Trainer partners and wardens cannot be caught.');
      return;
    }
    if (!canCaptureEnemy(catchTarget)) {
      sfx.play('error');
      showHint(`Too healthy — weaken it to ${getCaptureThresholdHp(catchTarget.maxHp)} HP or less first.`);
      return;
    }
    const idx = findCaptureCardIndex({ ...run, battle: current });
    if (idx < 0) {
      sfx.play('error');
      showHint('You need a Capture Orb in your hand.');
      return;
    }
    sfx.play('select');
    const res = actionsRef.current.catchMonster();
    processEvents(res.events, { energyAfter: res.run?.battle?.energy, runAfter: res.run });
  };

  const handleSwitchNext = () => {
    const current = battleRef.current;
    if (!current || current.phase !== 'player') return;
    const nextUid = findNextLivingUid(run.party, current.activeUid);
    const target = nextUid ? run.party.find((m) => m.uid === nextUid) : undefined;
    if (!target) {
      sfx.play('error');
      showHint('No other living wildkin can swap in.');
      return;
    }
    handleSwitch(target);
  };

  const openPile = (pile: BattlePileKind) => {
    sfx.play('click');
    setPileOpen(pile);
  };

  const openLog = () => {
    sfx.play('click');
    setLogOpen(true);
  };

  const openScout = () => {
    const current = battleRef.current;
    if (!current) return;
    if (getTargetEnemy(current).kind !== 'wild') {
      sfx.play('error');
      showHint('Scout works only on wild wildkin.');
      return;
    }
    sfx.play('select');
    setScoutOpen(true);
  };

  const handleEndTurn = () => {
    const current = battleRef.current;
    if (!current || current.phase !== 'player') return;
    setSelectedUid(null);
    setHint(null);
    sfx.play('click');
    const res = actionsRef.current.endTurn();
    processEvents(res.events, {
      energyAfter: res.run?.battle?.energy,
      runAfter: res.run,
      prefix: formatTurnEnd(enemyDef?.name),
    });
  };

  /* ------------------------- Keyboard shortcuts ---------------------- */
  useEffect(() => {
    if (modalOpen || localModalOpen) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable)
      ) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.repeat) return;
      const current = battleRef.current;
      if (!current) return;
      const key = event.key;
      const lower = key.toLowerCase();
      const onButton = Boolean(target?.closest('button, a, [role="button"], [role="link"]'));

      // The keys legend and battle log open in any phase and can pause an enemy turn.
      if (lower === 'k' || key === '?') {
        event.preventDefault();
        setKeysOpen(true);
        return;
      }

      if (lower === 'l') {
        event.preventDefault();
        openLog();
        return;
      }

      if (key === 'Escape') {
        setSelectedUid(null);
        setHint(null);
        return;
      }

      if (current.phase !== 'player') return;

      if (key >= '1' && key <= '9') {
        const idx = Number(key) - 1;
        if (idx < current.hand.length) {
          setSelectedUid(current.hand[idx].uid);
          setHint(null);
          sfx.play('select');
        }
        return;
      }

      if (lower === 'p' || (key === 'Enter' && !onButton)) {
        const idx = selectedUid ? current.hand.findIndex((c) => c.uid === selectedUid) : -1;
        if (idx < 0) {
          if (lower === 'p') showHint('Select a card first.', 'info');
          return;
        }
        event.preventDefault();
        attemptPlay(idx);
        return;
      }

      switch (lower) {
        case 'c':
          event.preventDefault();
          handleCatch();
          break;
        case 'x':
          event.preventDefault();
          handleSwitchNext();
          break;
        case 'd':
          event.preventDefault();
          openPile('draw');
          break;
        case 'f':
          event.preventDefault();
          openPile('discard');
          break;
        case 'h':
          event.preventDefault();
          openPile('exhaust');
          break;
        case 's':
          event.preventDefault();
          openScout();
          break;
        case 'e':
          event.preventDefault();
          handleEndTurn();
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // Handlers read the latest run/battle and selection for each key press.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalOpen, localModalOpen, selectedUid, run, battle]);

  /* ------------------------------ Render ----------------------------- */

  const intentIcon = intent.isAttack ? (
    <Swords size={18} strokeWidth={2.6} aria-hidden="true" />
  ) : intent.block ? (
    <Shield size={18} strokeWidth={2.6} aria-hidden="true" />
  ) : intent.strength ? (
    <Dumbbell size={18} strokeWidth={2.6} aria-hidden="true" />
  ) : (
    <Flame size={18} strokeWidth={2.6} aria-hidden="true" />
  );

  const intentTip = (
    <>
      <strong>{intent.moveName}.</strong> {intent.description ?? 'The enemy is winding up.'}{' '}
      {intent.isAttack
        ? `It will deal ${intent.damagePerHit} damage${(intent.hits ?? 1) > 1 ? ` per hit, ${intent.hits} hits` : ''} before Block.`
        : 'This move does not deal direct damage.'}{' '}
      {incoming?.isAttack
        ? `${incoming.totalDamage} incoming damage, ${incoming.blocked} absorbed by Block, ${incoming.hpLoss} HP lost. ${incoming.activeName} would have ${incoming.hpLeft} HP left.${incoming.lethal ? ' Lethal!' : ''}`
        : ''}{' '}
      {intent.effectiveness === 'super'
        ? 'It is super effective against your active wildkin (1.5×).'
        : intent.effectiveness === 'resisted'
          ? 'Your active wildkin resists this element (0.75×).'
          : ''}
    </>
  );

  return (
    <div
      className={`battle-screen ${shake ? 'is-shaking' : ''} ${battle.phase === 'enemy' ? 'is-enemy-phase' : ''}`}
      style={arenaStyle}
    >
      <RunHud
        run={run}
        subtitle={`${enemy.kind === 'wild' ? 'Wild Encounter' : enemy.kind === 'elite' ? 'Trainer Elite' : 'Grove Warden'} · Turn ${battle.turn}`}
        onDeck={onDeck}
        onBag={onBag}
        onMenu={onMenu}
        muted={muted}
        onMute={onMute}
      />

      {/* Enemy zone */}
      <section className={`battle-enemy ${isPack ? 'has-pack' : ''}`} aria-label={`Enemy: ${enemyDef.name}`}>
        {isPack ? (
          <div className="enemy-pack" role="group" aria-label="Enemies — tap one to target it">
            {battle.enemies.map((slotEnemy, index) => {
              const slotDef = getMonsterDef(slotEnemy.speciesId);
              const slotInfo = ELEMENT_INFO[slotDef.element];
              const dead = slotEnemy.hp <= 0;
              const isTarget = !dead && index === battle.targetIndex;
              const slotIntent = dead ? null : getEnemyIntent(slotEnemy, activeDef, activeStatus);
              return (
                <button
                  key={`${slotEnemy.speciesId}-${index}`}
                  type="button"
                  className={`enemy-pack__slot ${isTarget ? 'is-target' : ''} ${dead ? 'is-defeated' : ''}`}
                  style={{ '--slot-el': slotInfo.color } as CSSProperties}
                  onClick={() => {
                    if (dead || !isPlayerTurn || isTarget) return;
                    sfx.play('select');
                    actionsRef.current.setTarget(index);
                  }}
                  disabled={dead || !isPlayerTurn}
                  aria-pressed={isTarget}
                  aria-label={
                    dead
                      ? `${slotDef.name}, defeated`
                      : `${slotDef.name}, ${ELEMENT_INFO[slotDef.element].label} element, ${slotEnemy.hp} of ${slotEnemy.maxHp} HP${isTarget ? ', targeted' : ', tap to target'}. Next move: ${slotIntent?.text ?? ''}`
                  }
                >
                  <span className="enemy-pack__art" aria-hidden="true">
                    <MonsterArt monsterId={slotDef.id} />
                  </span>
                  <span className="enemy-pack__body">
                    <span className="enemy-pack__name">
                      {slotDef.name}
                      {isTarget ? <span className="enemy-pack__tag">Target</span> : null}
                    </span>
                    <span className="enemy-pack__hp">{dead ? 'Defeated' : `${slotEnemy.hp} / ${slotEnemy.maxHp} HP`}</span>
                    {slotIntent ? (
                      <span className="enemy-pack__intent">
                        <ElementIcon element={slotIntent.element} />
                        {slotIntent.text}
                      </span>
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}
        <div className="enemy-info">
          <div className="enemy-name-row">
            <span className="enemy-kind">{kindLabel}</span>
            <h2 className="enemy-name">{enemyDef.name}</h2>
            <span className="enemy-el" style={{ color: enemyInfo.color, background: `${enemyInfo.color}22` }}>
              <ElementIcon element={enemyDef.element} />
              {enemyInfo.label}
            </span>
          </div>
          <HpBar value={enemy.hp} max={enemy.maxHp} enemy marks={enemyHpMarks} />
          <div className="enemy-subrow">
            {enemyTraits.map((trait, index) => (
              <button
                key={trait.name}
                type="button"
                className={`enemy-trait ${index > 0 ? 'enemy-trait--extra' : ''} ${traitOpen ? 'is-open' : ''}`}
                title={trait.description}
                aria-label={`Habit — ${trait.name}: ${trait.description}`}
                aria-expanded={traitOpen}
                onClick={() => {
                  sfx.play('click');
                  setTraitOpen((open) => !open);
                }}
              >
                <Sparkles size={12} strokeWidth={2.6} aria-hidden="true" />
                <strong>{trait.name}</strong>
                <span className="enemy-trait__short">{trait.short}</span>
              </button>
            ))}
            <StatusChips status={enemy} />
            {enemy.kind === 'wild' ? (
              <div className="enemy-subrow__actions">
                <button
                  type="button"
                  className="scout-btn"
                  onClick={openScout}
                  aria-label={`Scout ${enemyDef.name} (S)`}
                  title={`Scout ${enemyDef.name}: catch cards and destination (S)`}
                >
                  <Eye size={14} strokeWidth={2.6} aria-hidden="true" />
                  Scout
                </button>
                {catchable ? (
                  <button
                    type="button"
                    className={`catch-btn ${captureIndex >= 0 && isPlayerTurn ? 'is-ready' : ''}`}
                    onClick={handleCatch}
                    disabled={!isPlayerTurn || captureIndex < 0}
                    title={
                      captureIndex >= 0
                        ? 'Play a Capture Orb to recruit this wildkin'
                        : 'You need a Capture Orb in your hand'
                    }
                  >
                    <Sparkles size={16} strokeWidth={2.6} aria-hidden="true" />
                    {captureIndex >= 0 && isPlayerTurn ? `Catch · ${captureCost} Energy` : 'Needs Capture Orb in hand'}
                  </button>
                ) : (
                  <span className="catch-note">
                    Catch below 30% HP <span>({thresholdHp} HP or less)</span>
                  </span>
                )}
              </div>
            ) : null}
          </div>
          {enemyTraits.length > 0 && traitOpen ? (
            <p className="enemy-trait-detail" role="note">
              {enemyTraits.map((trait, index) => (
                <span key={trait.name}>
                  {index > 0 ? ' ' : null}
                  <strong>{trait.name}:</strong> {trait.description}
                </span>
              ))}
            </p>
          ) : null}
        </div>

        <div className="enemy-intent-wrap" data-tutorial="intent">
          <Tip
            tip={intentTip}
            label={`Enemy intent: ${intent.text}. Show details`}
            triggerClassName={`intent-bubble ${battle.phase === 'enemy' ? 'is-acting' : ''} ${incoming?.lethal ? 'is-lethal' : ''} ${intent.effectiveness === 'super' ? 'is-danger' : intent.effectiveness === 'resisted' ? 'is-safe' : ''}`}
          >
            <span className="intent-icon">{intentIcon}</span>
            <span className="intent-copy">
              <span className="intent-kicker">Next move · {intent.moveName}</span>
              <span className="intent-text">
                <ElementIcon element={intent.element} className="intent-el" />
                {intent.text}
              </span>
            </span>
            {intent.isAttack && intent.effectiveness && intent.effectiveness !== 'neutral' ? (
              <span className={`intent-eff intent-eff--${intent.effectiveness}`}>
                {intent.effectiveness === 'super' ? 'Strong vs you' : 'You resist'}
              </span>
            ) : null}
          </Tip>
          {upcomingIntents.length > 0 ? (
            <div className="intent-next" aria-label="Enemy moves after this one">
              {upcomingIntents.map((next, idx) => (
                <span
                  key={`${next.moveId}-${idx}`}
                  className={`intent-next__item ${next.effectiveness === 'super' ? 'is-danger' : next.effectiveness === 'resisted' ? 'is-safe' : ''}`}
                  title={`${idx === 0 ? 'Next move' : 'Move after that'}: ${next.moveName} — ${next.text}`}
                >
                  <span className="intent-next__step">{idx === 0 ? 'Then' : 'After'}</span>
                  <strong>{next.moveName}</strong>
                  <span className="intent-next__text">{next.text}</span>
                  {next.effectiveness === 'super' ? (
                    <span className="intent-next__eff intent-next__eff--danger">Strong</span>
                  ) : next.effectiveness === 'resisted' ? (
                    <span className="intent-next__eff intent-next__eff--safe">Resist</span>
                  ) : null}
                </span>
              ))}
            </div>
          ) : null}
          {incoming ? (
            <div
              className={`incoming-preview ${incoming.lethal ? 'is-lethal' : incoming.isAttack ? '' : 'is-safe'}`}
              role="status"
              aria-live="polite"
              aria-label={
                incoming.isAttack
                  ? `Incoming damage: ${incoming.totalDamage}. ${incoming.blocked} blocked. ${incoming.activeName} loses ${incoming.hpLoss} HP and has ${incoming.hpLeft} left.${incoming.lethal ? ' Lethal!' : ''}`
                  : 'Next enemy move deals no direct damage.'
              }
            >
              {incoming.isAttack ? (
                <>
                  <span className="incoming-preview__kicker">Incoming</span>
                  <strong className="incoming-preview__total">{incoming.totalDamage} dmg</strong>
                  {incoming.blocked > 0 ? (
                    <span className="incoming-preview__step">− {incoming.blocked} Block</span>
                  ) : null}
                  <ArrowRight size={12} aria-hidden="true" />
                  <span className="incoming-preview__step">
                    HP {activeMonster.hp} → {incoming.hpLeft}
                  </span>
                  {incoming.lethal ? (
                    <span className="incoming-preview__lethal">Lethal!</span>
                  ) : incoming.hpLoss > 0 ? (
                    <span className="incoming-preview__loss">−{incoming.hpLoss} HP</span>
                  ) : (
                    <span className="incoming-preview__safe">No HP loss</span>
                  )}
                </>
              ) : (
                <>
                  <span className="incoming-preview__kicker">Incoming</span>
                  <span className="incoming-preview__safe">No direct damage</span>
                </>
              )}
            </div>
          ) : null}
        </div>

        <div
          className={`enemy-art-wrap ${enemyHit ? 'fx-hit' : ''} ${enemyAttack ? 'fx-lunge-enemy' : ''} ${
            captured ? 'fx-capture' : ''
          } ${bossIntro ? 'is-boss-intro' : ''}`}
        >
          <ArenaBackdrop element={enemyDef.element} />
          <div className="arena-glow" aria-hidden="true" />
          <MonsterArt monsterId={enemyDef.id} className={`enemy-art anim-idle anim-idle--${enemyDef.element}`} />
          {bossIntro ? <div className="boss-intro-ring" aria-hidden="true" /> : null}
          {captured ? <CatchBurst /> : null}
          <div className="fx-layer" aria-hidden="true">
            {floats.enemy.map((fx) => (
              <span
                key={fx.id}
                className={`float-text float-text--${fx.tone}`}
                style={{
                  left: `calc(50% + ${FLOAT_DX[fx.slot % FLOAT_DX.length]}px)`,
                  top: `${FLOAT_TOP[fx.slot % FLOAT_TOP.length]}%`,
                  animationDelay: `${fx.delay}ms`,
                }}
              >
                {fx.text}
              </span>
            ))}
          </div>
        </div>

        {battle.phase === 'enemy' ? (
          <div className="enemy-turn-veil">
            <span className="enemy-turn-kicker">Enemy turn</span>
            <strong>
              {isPack ? 'Enemies act…' : `${enemyDef.name} uses ${intent.moveName}`}
            </strong>
          </div>
        ) : null}
      </section>

      {/* Player zone */}
      <section className="battle-player" aria-label={`Active wildkin: ${activeDef.name}`}>
        <div className={`player-art-wrap ${playerHit ? 'fx-hit' : ''} ${playerAttack ? 'fx-lunge' : ''}`}>
          <div className="player-aura" aria-hidden="true" />
          <MonsterArt
            key={activeMonster.uid}
            monsterId={activeDef.id}
            className={`player-art anim-idle anim-idle--${activeDef.element}`}
          />
          <div className="fx-layer" aria-hidden="true">
            {floats.player.map((fx) => (
              <span
                key={fx.id}
                className={`float-text float-text--${fx.tone}`}
                style={{
                  left: `calc(50% + ${FLOAT_DX[fx.slot % FLOAT_DX.length]}px)`,
                  top: `${FLOAT_TOP[fx.slot % FLOAT_TOP.length]}%`,
                  animationDelay: `${fx.delay}ms`,
                }}
              >
                {fx.text}
              </span>
            ))}
          </div>
        </div>

        <div className="player-info">
          <div className="player-name-row">
            <h2 className="player-name">{activeDef.name}</h2>
            <span className="player-el" style={{ color: activeInfo.color, background: `${activeInfo.color}22` }}>
              <ElementIcon element={activeDef.element} />
              {activeInfo.label}
            </span>
          </div>
          <HpBar value={activeMonster.hp} max={activeMonster.maxHp} />
          <StatusChips status={activeStatus} />
          {activePerk ? (
            <div
              className="species-perk species-perk--battle"
              title={`${activePerk.name} — ${activePerk.description}`}
              aria-label={`Signature perk: ${activePerk.name}. ${activePerk.description}`}
            >
              <Sparkles size={12} aria-hidden="true" />
              <span className="species-perk__text">
                <strong>{activePerk.name}</strong> · {activePerk.description}
              </span>
            </div>
          ) : null}
          {activeRequest && activeRequestDef ? (
            <div
              className="battle-request"
              aria-label={`${getRequestOwnerName(activeRequestDef)} request: ${activeRequestDef.description} Progress ${getRequestProgressText(activeRequest)}. Reward: ${activeRequestDef.rewardLabel}.`}
              title={`${getRequestOwnerName(activeRequestDef)} — ${activeRequestDef.title}: ${activeRequestDef.description} Reward: ${activeRequestDef.rewardLabel}.`}
            >
              <PawPrint size={12} aria-hidden="true" />
              <span className="battle-request__text">
                <strong>{getRequestOwnerName(activeRequestDef)}</strong> · {activeRequestDef.title}
              </span>
              <span className="battle-request__progress">{getRequestProgressText(activeRequest)}</span>
            </div>
          ) : null}
        </div>

        <div className="energy-wrap">
          <div
            className={`energy-orb ${battle.energy <= 0 ? 'is-empty' : ''}`}
            role="img"
            aria-label={`${battle.energy} of ${battle.maxEnergy} Energy`}
          >
            <span className="energy-orb__spark" aria-hidden="true" />
            <strong>{battle.energy}</strong>
            <span className="energy-orb__label">Energy</span>
            <span className="energy-orb__max">/ {battle.maxEnergy}</span>
          </div>
          {battle.exhaustPile.length > 0 ? (
            <button
              type="button"
              className="exhaust-chip"
              onClick={() => openPile('exhaust')}
              aria-label={`Open exhaust pile, ${battle.exhaustPile.length} card${battle.exhaustPile.length === 1 ? '' : 's'}`}
              title="View exhaust pile (H)"
            >
              Exhausted {battle.exhaustPile.length}
            </button>
          ) : null}
        </div>

        <div className="bench-wrap" aria-label="Your party">
          {run.party.map((member) => {
            const isActive = member.uid === battle.activeUid;
            const fainted = member.hp <= 0;
            const def = getMonsterDef(member.speciesId);
            const info = ELEMENT_INFO[def.element];
            const pct = Math.max(0, Math.min(100, (member.hp / Math.max(1, member.maxHp)) * 100));
            return (
              <button
                key={member.uid}
                type="button"
                className={`bench-chip ${isActive ? 'is-active' : ''} ${fainted ? 'is-fainted' : ''}`}
                onClick={() => handleSwitch(member)}
                disabled={isActive || fainted || !isPlayerTurn}
                aria-label={
                  isActive
                    ? `${def.name}, active`
                    : fainted
                      ? `${def.name}, fainted`
                      : `Swap in ${def.name} for 1 Energy`
                }
                title={
                  isActive
                    ? `${def.name} is active`
                    : fainted
                      ? `${def.name} has fainted`
                      : `Swap in ${def.name} (costs 1 Energy)`
                }
              >
                <span className="bench-chip__art" style={{ background: `radial-gradient(circle at 50% 35%, ${info.soft}, ${info.color}55 70%, transparent)` }}>
                  <MonsterArt monsterId={def.id} />
                </span>
                <span className="bench-chip__info">
                  <strong>{def.name}</strong>
                  <span className="bench-chip__hp">
                    {member.hp}/{member.maxHp} HP
                  </span>
                  <span className="bench-chip__bar" aria-hidden="true">
                    <i style={{ width: `${pct}%`, background: fainted ? '#776b5e' : pct <= 30 ? '#f0705a' : pct <= 55 ? '#f2b34a' : '#88cd72' }} />
                  </span>
                </span>
                <span className={`bench-chip__tag ${isActive ? 'is-active' : ''}`}>
                  {isActive ? 'Active' : fainted ? 'Fainted' : 'Swap 1'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Hand dock */}
      <section className="battle-hand" aria-label="Your hand and turn controls">
        <div className="battle-hand__inner">
          <div className={`selection-bar ${selectedInst ? 'has-selection' : ''}`}>
            <div className="dock-info" aria-live="polite">
              {selectedInst && selectedStats ? (
                <>
                  <div className="dock-title">
                    <strong>{selectedStats.name}</strong>
                    <span className="dock-cost">{selectedCost ?? selectedStats.cost} Energy</span>
                    {!selectedPlayable ? <span className="dock-reason">{selectedReason}</span> : null}
                  </div>
                  <p className="dock-text">
                    <KeywordText text={selectedStats.text} />
                  </p>
                  {selectedPreview ? <CardResultPreview preview={selectedPreview} /> : null}
                  {selectedTips.length > 0 ? (
                    <p className="dock-tips">{selectedTips.map((t) => t.short).join(' · ')}</p>
                  ) : null}
                </>
              ) : (
                <>
                  <p className={`dock-hint ${hint ? `dock-hint--${hint.tone}` : ''}`}>
                    {hint ? hint.text : isPlayerTurn ? 'Tap a card to read it. Tap it again to play.' : 'The enemy is acting…'}
                  </p>
                  <p className="dock-keys hide-sm">
                    1–9 select · P play · C catch · X swap · D/F/H piles · L log · S scout · E end · K keys
                  </p>
                </>
              )}
            </div>
            <div className="dock-actions">
              <button
                type="button"
                className="icon-btn icon-btn--sm battle-log-btn"
                onClick={openLog}
                aria-label="Open battle log (L)"
                title="Battle log (L)"
              >
                <ScrollText size={17} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="icon-btn icon-btn--sm dock-keys-btn"
                onClick={() => {
                  sfx.play('click');
                  setKeysOpen(true);
                }}
                aria-label="Show battle keys (K)"
                title="Battle keys (K)"
              >
                <Keyboard size={17} aria-hidden="true" />
              </button>
              {selectedInst ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm dock-play"
                  onClick={() => attemptPlay(selectedIndex)}
                  disabled={!selectedPlayable || !isPlayerTurn}
                  title={selectedPlayable ? 'Play this card' : selectedReason}
                >
                  <Play size={16} fill="currentColor" aria-hidden="true" />
                  Play
                </button>
              ) : null}
              <button
                type="button"
                className="btn btn-gold btn-sm dock-endturn"
                onClick={handleEndTurn}
                disabled={!isPlayerTurn}
                data-tutorial="end-turn"
                title={
                  incoming?.isAttack
                    ? `End turn. Incoming ${incoming.totalDamage} dmg: ${incoming.blocked} blocked, ${incoming.hpLoss} HP lost, ${incoming.hpLeft} HP left.${incoming.lethal ? ' Lethal!' : ''}`
                    : 'End turn. Next enemy move deals no direct damage.'
                }
              >
                End turn
                <ChevronRight size={17} strokeWidth={2.8} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="hand-stage">
            <button
              type="button"
              className="pile-wrap pile-wrap--left pile-stack"
              onClick={() => openPile('draw')}
              aria-label={`Open draw pile, ${battle.drawPile.length} cards`}
              title={`View draw pile (D). ${battle.drawPile.length} cards left; order hidden.`}
            >
              <Layers size={18} aria-hidden="true" />
              <strong>{battle.drawPile.length}</strong>
              <span>Draw</span>
            </button>

            <div className="hand-fan" style={fanStyle} role="group" aria-label="Cards in hand">
              {battle.hand.length === 0 ? (
                <div className="hand-empty">
                  {battle.phase === 'enemy' ? (
                    <>
                      <ArrowRight size={18} aria-hidden="true" /> The enemy is acting…
                    </>
                  ) : (
                    'No cards in hand.'
                  )}
                </div>
              ) : (
                battle.hand.map((inst, idx) => {
                  const def = getCardDef(inst.cardId);
                  const stats = getCardStats(def, inst.upgraded, inst.upgradePath);
                  const cost = getEffectiveCardCost(run, battle, def, inst.upgraded, inst.upgradePath);
                  const isSelected = inst.uid === selectedUid;
                  const playable = isPlayerTurn && canPlayCardInstance(run, inst);
                  const isCapture = Boolean(stats.effects.capture);
                  const catchReady = isCapture && catchable && playable;
                  const n = battle.hand.length;
                  const center = (n - 1) / 2;
                  const compact = vw < 700 || vh < 560;
                  const angle = n > 1 ? (idx - center) * (compact ? 2.2 : 2.8) : 0;
                  const curve = Math.pow(Math.abs(idx - center), 1.5) * (compact ? 1.4 : 1.8);
                  return (
                    <button
                      key={inst.uid}
                      type="button"
                      className={`hand-card ${isSelected ? 'is-selected' : ''} ${playable ? 'is-playable' : 'is-unplayable'} ${catchReady ? 'is-catchable' : ''}`}
                      style={
                        {
                          '--rot': `${angle}deg`,
                          '--curve': `${curve}px`,
                          marginLeft: idx === 0 ? 0 : 'calc(var(--hand-w) * -1 * var(--hand-overlap))',
                          zIndex: isSelected ? 45 : idx + 1,
                          animationDelay: `${Math.min(idx, 8) * 42}ms`,
                        } as CSSProperties
                      }
                      onClick={() => handleCardClick(idx)}
                      aria-label={`${stats.name}${inst.upgraded ? ', upgraded' : ''}, ${ELEMENT_INFO[def.element].label} ${def.type}, costs ${cost} Energy. ${stats.text}${keywordHelpSuffix(stats.text)}${playable ? '' : ` (${unplayableReason(run, inst)})`}`}
                      aria-pressed={isSelected}
                      disabled={!isPlayerTurn}
                    >
                      <CardView
                        cardId={inst.cardId}
                        upgraded={inst.upgraded}
                        upgradePath={inst.upgradePath}
                        cost={cost}
                        playable={playable}
                        catchReady={catchReady}
                        keywordsInButton
                      />
                    </button>
                  );
                })
              )}
            </div>

            <button
              type="button"
              className="pile-wrap pile-wrap--right pile-stack"
              onClick={() => openPile('discard')}
              aria-label={`Open discard pile, ${battle.discardPile.length} cards`}
              title={`View discard pile (F). ${battle.discardPile.length} cards; ${battle.exhaustPile.length} exhausted this battle.`}
            >
              <RotateCcw size={18} aria-hidden="true" />
              <strong>{battle.discardPile.length}</strong>
              <span>Discard</span>
            </button>
          </div>
        </div>
      </section>

      <BattleAnnouncer message={announcement.message} nonce={announcement.nonce} />

      {banner ? (
        <div key={banner.id} className={`battle-banner battle-banner--${banner.tone}`} aria-hidden="true">
          {banner.text}
        </div>
      ) : null}

      {pileOpen ? (
        <BattlePileModal
          pile={pileOpen}
          cards={
            pileOpen === 'draw'
              ? battle.drawPile
              : pileOpen === 'discard'
                ? battle.discardPile
                : battle.exhaustPile
          }
          onClose={() => setPileOpen(null)}
        />
      ) : null}

      {scoutOpen ? <ScoutModal run={run} onClose={() => setScoutOpen(false)} /> : null}

      {logOpen ? <BattleLogModal log={battle.log} onClose={() => setLogOpen(false)} /> : null}

      {keysOpen ? (
        <Modal title="Battle keys" onClose={() => setKeysOpen(false)} narrow>
          <div className="battle-keys">
            <p className="modal-lede">Play a whole turn from the keyboard. Shortcuts pause while any dialog is open.</p>
            <dl className="battle-keys__list">
              <div>
                <dt>
                  <kbd>1</kbd>–<kbd>9</kbd>
                </dt>
                <dd>Select a card in hand (1 is the leftmost card).</dd>
              </div>
              <div>
                <dt>
                  <kbd>P</kbd> or <kbd>Enter</kbd>
                </dt>
                <dd>Play the selected card. Enter works when focus is not on a button or link.</dd>
              </div>
              <div>
                <dt>
                  <kbd>C</kbd>
                </dt>
                <dd>Catch the wild enemy when it is below 30% HP and a Capture Orb is in hand.</dd>
              </div>
              <div>
                <dt>
                  <kbd>X</kbd>
                </dt>
                <dd>Swap to the next living party member (costs 1 Energy).</dd>
              </div>
              <div>
                <dt>
                  <kbd>D</kbd> <kbd>F</kbd> <kbd>H</kbd>
                </dt>
                <dd>Open the draw, discard, or exhaust pile.</dd>
              </div>
              <div>
                <dt>
                  <kbd>S</kbd>
                </dt>
                <dd>Scout a wild enemy: catch cards and where it joins.</dd>
              </div>
              <div>
                <dt>
                  <kbd>L</kbd>
                </dt>
                <dd>Open the battle log. Damage lines expand to show their math.</dd>
              </div>
              <div>
                <dt>
                  <kbd>E</kbd>
                </dt>
                <dd>End your turn.</dd>
              </div>
              <div>
                <dt>
                  <kbd>K</kbd> or <kbd>?</kbd>
                </dt>
                <dd>Open or close this keys legend.</dd>
              </div>
              <div>
                <dt>
                  <kbd>Esc</kbd>
                </dt>
                <dd>Clear the selected card or close an open dialog.</dd>
              </div>
            </dl>
            <p className="battle-keys__note">
              Card shortcuts only act on your turn. Shortcuts are ignored while typing or when Ctrl, Alt, or ⌘ is held.
            </p>
          </div>
        </Modal>
      ) : null}

    </div>
  );
}

export default BattleScreen;
