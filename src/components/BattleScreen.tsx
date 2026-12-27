import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowRight,
  ChevronRight,
  Dumbbell,
  Flame,
  Layers,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import { sfx, type SfxName } from '../audio/sound';
import { ElementIcon } from '../art/ElementIcon';
import { MonsterArt } from '../art/MonsterArt';
import { CardView } from './CardView';
import { HpBar } from './HpBar';
import { KeywordText, keywordHelpSuffix, keywordTipsIn } from './KeywordText';
import { RunHud } from './RunHud';
import { StatusChips } from './StatusChips';
import { Tip } from './Tip';
import {
  canPlayCardInstance,
  findCaptureCardIndex,
  getActiveMonster,
} from '../game/combat';
import {
  canCaptureEnemy,
  emptyStatus,
  ELEMENT_INFO,
  getCaptureThresholdHp,
  getEnemyIntent,
  getMonsterDef,
} from '../game/rules';
import { getCardDef, getCardStats } from '../game/rules';
import type { GameActions, GameResult } from '../game/useGame';
import type { CardInstance, CombatEvent, MonsterInstance, RunState } from '../game/types';

export interface BattleScreenProps {
  run: RunState;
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
  const stats = getCardStats(def, inst.upgraded);
  if (stats.cost > b.energy) return `Needs ${stats.cost} Energy — you have ${b.energy}.`;
  if (stats.effects.capture) {
    if (b.enemy.kind !== 'wild') return 'Trainer partners and wardens cannot be caught.';
    return 'Too healthy — weaken it below 30% HP first.';
  }
  return 'Cannot play this right now.';
}

function formatStatusName(status: string): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function BattleScreen({ run, actions, muted, onMute, onDeck, onBag, onMenu, modalOpen }: BattleScreenProps) {
  const battle = run.battle;
  const { vw, vh } = useViewportSize();
  const actionsRef = useRef(actions);
  actionsRef.current = actions;

  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [floats, setFloats] = useState<{ enemy: FloatFx[]; player: FloatFx[] }>({ enemy: [], player: [] });
  const [enemyHit, setEnemyHit] = useState(false);
  const [playerHit, setPlayerHit] = useState(false);
  const [shake, setShake] = useState(false);
  const [banner, setBanner] = useState<BannerFx | null>(null);
  const [hint, setHint] = useState<SelectionHint | null>(null);

  const timersRef = useRef<number[]>([]);
  const floatIdRef = useRef(0);
  const bannerIdRef = useRef(0);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const timer = window.setTimeout(fn, ms);
    timersRef.current.push(timer);
  }, []);

  useEffect(() => {
    return () => {
      for (const timer of timersRef.current) window.clearTimeout(timer);
      timersRef.current = [];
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
    (events: CombatEvent[]) => {
      if (!events || events.length === 0) return;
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
              if (ev.amount > 0) setPlayerHit(true);
              if (ev.amount > 0 || ev.blocked > 0) setShake(true);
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
    },
    [schedule],
  );

  const battleRef = useRef(battle);
  battleRef.current = battle;

  /* ---- Enemy turn auto-resolve (also resumes after a reload) ---- */
  const phase = battle?.phase;
  const turn = battle?.turn;
  useEffect(() => {
    // Wait for any open modal (deck, bag, menu, help) before the enemy acts.
    if (phase !== 'enemy' || modalOpen) return;
    const timer = window.setTimeout(() => {
      const res = actionsRef.current.resolveEnemyTurn();
      processEvents(res.events);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [phase, turn, modalOpen, processEvents]);

  const activeMonster = getActiveMonster(run);
  const enemyDef = battle ? getMonsterDef(battle.enemy.speciesId) : null;

  const fanStyle = useMemo(() => {
    const n = battle?.hand.length ?? 0;
    const compact = vw < 700 || vh < 560;
    const cardW = vh < 560
      ? Math.max(76, Math.min(92, Math.round(vh * 0.225)))
      : compact
        ? Math.max(98, Math.min(124, Math.round(vw * 0.3)))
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

  if (!battle || !activeMonster || !enemyDef) return null;

  const enemy = battle.enemy;
  const enemyInfo = ELEMENT_INFO[enemyDef.element];
  const activeDef = getMonsterDef(activeMonster.speciesId);
  const activeInfo = ELEMENT_INFO[activeDef.element];
  const activeStatus = battle.partyStatus[activeMonster.uid] ?? emptyStatus();
  const intent = getEnemyIntent(enemy, activeDef, activeStatus);
  const isPlayerTurn = battle.phase === 'player';
  const catchable = canCaptureEnemy(enemy);
  const captureIndex = isPlayerTurn ? findCaptureCardIndex(run) : -1;
  const thresholdHp = getCaptureThresholdHp(enemy.maxHp);
  const selectedIndex = selectedUid ? battle.hand.findIndex((c) => c.uid === selectedUid) : -1;
  const selectedInst = selectedIndex >= 0 ? battle.hand[selectedIndex] : null;
  const selectedDef = selectedInst ? getCardDef(selectedInst.cardId) : null;
  const selectedStats = selectedInst && selectedDef ? getCardStats(selectedDef, selectedInst.upgraded) : null;
  const selectedPlayable = selectedIndex >= 0 ? canPlayCardInstance(run, battle.hand[selectedIndex]) : false;
  const selectedReason = selectedInst && !selectedPlayable ? unplayableReason(run, selectedInst) : '';
  const selectedTips = selectedStats ? keywordTipsIn(selectedStats.text).slice(0, 2) : [];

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
    processEvents(res.events);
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
    processEvents(res.events);
  };

  const handleCatch = () => {
    const current = battleRef.current;
    if (!current || current.phase !== 'player') return;
    const idx = findCaptureCardIndex({ ...run, battle: current });
    if (idx < 0) {
      sfx.play('error');
      showHint('You need a Capture Orb in your hand.');
      return;
    }
    sfx.play('select');
    const res = actionsRef.current.catchMonster();
    processEvents(res.events);
  };

  const handleEndTurn = () => {
    const current = battleRef.current;
    if (!current || current.phase !== 'player') return;
    setSelectedUid(null);
    setHint(null);
    sfx.play('click');
    const res = actionsRef.current.endTurn();
    processEvents(res.events);
  };

  /* ------------------------- Keyboard shortcuts ---------------------- */
  useEffect(() => {
    if (modalOpen) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const current = battleRef.current;
      if (!current || current.phase !== 'player') return;
      if (event.key >= '1' && event.key <= '9') {
        const idx = Number(event.key) - 1;
        if (idx < current.hand.length) {
          setSelectedUid(current.hand[idx].uid);
          setHint(null);
          sfx.play('select');
        }
      } else if (event.key === 'Escape') {
        setSelectedUid(null);
      } else if (event.key.toLowerCase() === 'e' && !event.repeat) {
        if (target && target.tagName === 'BUTTON' && target.closest('.battle-screen')) {
          // 'e' typed while a button is focused still ends the turn; harmless.
        }
        event.preventDefault();
        handleEndTurn();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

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
      <section className="battle-enemy" aria-label={`Enemy: ${enemyDef.name}`}>
        <div className="enemy-info">
          <div className="enemy-name-row">
            <span className="enemy-kind">{kindLabel}</span>
            <h2 className="enemy-name">{enemyDef.name}</h2>
            <span className="enemy-el" style={{ color: enemyInfo.color, background: `${enemyInfo.color}22` }}>
              <ElementIcon element={enemyDef.element} />
              {enemyInfo.label}
            </span>
          </div>
          <HpBar value={enemy.hp} max={enemy.maxHp} enemy />
          <div className="enemy-subrow">
            <StatusChips status={enemy} />
            {enemy.kind === 'wild' ? (
              catchable ? (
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
                  {captureIndex >= 0 && isPlayerTurn ? 'Catch · 1 Energy' : 'Needs Capture Orb in hand'}
                </button>
              ) : (
                <span className="catch-note">
                  Catch below 30% HP <span>({thresholdHp} HP or less)</span>
                </span>
              )
            ) : null}
          </div>
        </div>

        <div className="enemy-intent-wrap">
          <Tip
            tip={intentTip}
            label={`Enemy intent: ${intent.text}. Show details`}
            triggerClassName={`intent-bubble ${battle.phase === 'enemy' ? 'is-acting' : ''} ${intent.effectiveness === 'super' ? 'is-danger' : intent.effectiveness === 'resisted' ? 'is-safe' : ''}`}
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
        </div>

        <div className={`enemy-art-wrap ${enemyHit ? 'fx-hit' : ''}`}>
          <div className="arena-glow" aria-hidden="true" />
          <MonsterArt monsterId={enemyDef.id} className="enemy-art anim-idle" />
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
          <div className="enemy-turn-veil" aria-live="polite">
            <span className="enemy-turn-kicker">Enemy turn</span>
            <strong>
              {enemyDef.name} uses {intent.moveName}
            </strong>
          </div>
        ) : null}
      </section>

      {/* Player zone */}
      <section className="battle-player" aria-label={`Active wildkin: ${activeDef.name}`}>
        <div className={`player-art-wrap ${playerHit ? 'fx-hit' : ''}`}>
          <div className="player-aura" aria-hidden="true" />
          <MonsterArt key={activeMonster.uid} monsterId={activeDef.id} className="player-art anim-idle" />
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
          {battle.exhaustPile.length > 0 ? <span className="exhaust-chip">Exhausted {battle.exhaustPile.length}</span> : null}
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
                    <span className="dock-cost">{selectedStats.cost} Energy</span>
                    {!selectedPlayable ? <span className="dock-reason">{selectedReason}</span> : null}
                  </div>
                  <p className="dock-text">
                    <KeywordText text={selectedStats.text} />
                  </p>
                  {selectedTips.length > 0 ? (
                    <p className="dock-tips">{selectedTips.map((t) => t.short).join(' · ')}</p>
                  ) : null}
                </>
              ) : (
                <>
                  <p className={`dock-hint ${hint ? `dock-hint--${hint.tone}` : ''}`}>
                    {hint ? hint.text : isPlayerTurn ? 'Tap a card to read it. Tap it again to play.' : 'The enemy is acting…'}
                  </p>
                  <p className="dock-keys hide-sm">Keys 1–5 select a card · E ends the turn</p>
                </>
              )}
            </div>
            <div className="dock-actions">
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
              >
                End turn
                <ChevronRight size={17} strokeWidth={2.8} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="hand-stage">
            <Tip
              tip={
                <>
                  <strong>Draw pile.</strong> {battle.drawPile.length} cards left. When it runs out, the discard pile
                  shuffles back in.
                </>
              }
              label={`Draw pile: ${battle.drawPile.length} cards`}
              className="pile-wrap pile-wrap--left"
              triggerClassName="pile-stack"
              align="left"
            >
              <Layers size={18} aria-hidden="true" />
              <strong>{battle.drawPile.length}</strong>
              <span>Draw</span>
            </Tip>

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
                  const stats = getCardStats(def, inst.upgraded);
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
                      aria-label={`${stats.name}, costs ${stats.cost} Energy. ${stats.text}${keywordHelpSuffix(stats.text)}${playable ? '' : ` (${unplayableReason(run, inst)})`}`}
                      aria-pressed={isSelected}
                      disabled={!isPlayerTurn}
                    >
                      <CardView
                        cardId={inst.cardId}
                        upgraded={inst.upgraded}
                        playable={playable}
                        catchReady={catchReady}
                        keywordsInButton
                      />
                    </button>
                  );
                })
              )}
            </div>

            <Tip
              tip={
                <>
                  <strong>Discard pile.</strong> {battle.discardPile.length} cards. {battle.exhaustPile.length} card
                  {battle.exhaustPile.length === 1 ? '' : 's'} exhausted this battle.
                </>
              }
              label={`Discard pile: ${battle.discardPile.length} cards`}
              className="pile-wrap pile-wrap--right"
              triggerClassName="pile-stack"
              align="right"
            >
              <RotateCcw size={18} aria-hidden="true" />
              <strong>{battle.discardPile.length}</strong>
              <span>Discard</span>
            </Tip>
          </div>
        </div>
      </section>

      {banner ? (
        <div key={banner.id} className={`battle-banner battle-banner--${banner.tone}`} role="status">
          {banner.text}
        </div>
      ) : null}

    </div>
  );
}

export default BattleScreen;
