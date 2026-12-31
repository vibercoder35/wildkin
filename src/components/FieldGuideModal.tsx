import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  BookOpen,
  CalendarDays,
  Check,
  Copy,
  Crown,
  Eye,
  Flame,
  Footprints,
  Hash,
  Heart,
  History,
  Layers,
  Lock,
  MapPin,
  Mountain,
  Package,
  PawPrint,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Swords,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { sfx } from '../audio/sound';
import { ElementIcon } from '../art/ElementIcon';
import { MonsterArt } from '../art/MonsterArt';
import { CARDS } from '../data/cards';
import { BOSS_IDS, EARLY_WILD_IDS, ELITE_IDS, LATE_WILD_IDS, MONSTERS, STARTER_IDS } from '../data/monsters';
import { ALL_RELIC_IDS, FORGED_RELIC_IDS, RELICS } from '../data/relics';
import { getActiveOathRules, OATH_RULES, oathLabel, oathRoman } from '../game/oath';
import { getChallenge } from '../game/challenges';
import { getStarterLoadout } from '../game/loadouts';
import { buildReplayOptions } from '../game/seed';
import { buildGauntletReplayOptions, formatGauntletTime, GAUNTLET_ROUNDS } from '../game/gauntlet';
import { getDailyGoal, isDailyGoalMet } from '../game/daily';
import {
  formatLogOutcome,
  formatRunLogShareText,
  getDailyCalendar,
  getDailyStreak,
} from '../game/records';
import {
  BOND_CARD_LEVEL,
  BOND_EVOLVED_LEVEL,
  BOND_LEVEL_DESCRIPTIONS,
  BOND_THRESHOLDS,
  getBondLevel,
  getBondProgress,
  getEvolvedMonsterName,
  isBondableSpecies,
} from '../game/progression';
import {
  MILESTONES,
  getEquippedTitle,
  getMilestoneProgress,
  type MilestoneIcon,
} from '../game/milestones';
import { getBattleNotes, getBondRoadmap, getWhereToFind } from '../game/fieldGuideInfo';
import { getSpeciesPerk } from '../game/speciesPerks';
import { ELEMENT_INFO, ELEMENT_ORDER, getCardStats } from '../game/rules';
import { formatSeed, getUtcDateKey } from '../game/seed';
import type {
  CardDef,
  CardType,
  Element,
  MetaState,
  MonsterRole,
  Rarity,
  RelicDef,
  RelicRarity,
  RunLogEntry,
  RunState,
  StarterRecord,
  StartRunOptions,
} from '../game/types';
import { MAX_OATH } from '../game/types';
import { CardView } from './CardView';
import { KeywordText } from './KeywordText';
import { Modal } from './Modal';
import { RunRecapModal } from './RunRecapModal';
import '../styles/codex-extras.css';
import '../styles/followup-guide.css';
import '../styles/field-guide-notes.css';
import '../styles/species-perks.css';

export interface FieldGuideModalProps {
  meta: MetaState;
  onClose: () => void;
  onReplay: (starterId: string, options: StartRunOptions) => void;
  /** Active climbs, used to mark which cards and held items are owned right now. */
  runs?: RunState[];
  /** Pick or clear the cosmetic profile title from the Milestones tab. */
  onSetTitle?: (milestoneId: string | null) => void;
}

type Tab = 'wildkin' | 'bonds' | 'cards' | 'relics' | 'milestones' | 'records';

const MILESTONE_ICONS: Record<MilestoneIcon, LucideIcon> = {
  paw: PawPrint,
  crown: Crown,
  sparkles: Sparkles,
  heart: Heart,
  flame: Flame,
  trophy: Trophy,
  mountain: Mountain,
  package: Package,
  layers: Layers,
  hash: Hash,
  calendar: CalendarDays,
  cards: BookOpen,
};
type SpeciesStatus = 'partner' | 'caught' | 'seen' | 'faced' | 'unknown';
type CodexState = 'owned' | 'seen' | 'unknown';
type CodexFilter = 'all' | CodexState;
type ElementFilter = 'all' | Element | 'none';

interface SpeciesGroup {
  key: string;
  title: string;
  caption: string;
  ids: string[];
}

const WILD_IDS = [...EARLY_WILD_IDS, ...LATE_WILD_IDS];
const ALL_IDS = [...STARTER_IDS, ...EARLY_WILD_IDS, ...LATE_WILD_IDS, ...ELITE_IDS, ...BOSS_IDS].filter((id) => MONSTERS[id]);

const GROUPS: SpeciesGroup[] = [
  { key: 'starters', title: 'Starters', caption: 'Partner wildkin', ids: STARTER_IDS },
  { key: 'wild', title: 'Wild wildkin', caption: 'Catch to recruit', ids: WILD_IDS },
  { key: 'elites', title: 'Trainer elites', caption: 'Cannot be caught', ids: ELITE_IDS },
  { key: 'boss', title: 'Grove Wardens', caption: 'Floor 13', ids: BOSS_IDS },
];

const STATUS_LABEL: Record<SpeciesStatus, string> = {
  partner: 'Partner',
  caught: 'Caught',
  seen: 'Seen',
  faced: 'Faced',
  unknown: 'Unseen',
};

const ROLE_LABEL: Record<MonsterRole, string> = {
  starter: 'Starter wildkin',
  wild: 'Wild wildkin',
  elite: 'Trainer elite',
  boss: 'Grove Warden',
};

const CARD_TYPE_LABEL: Record<CardType, string> = {
  attack: 'Attack',
  skill: 'Skill',
  power: 'Power',
  capture: 'Capture',
};

const CARD_RARITY_LABEL: Record<Rarity, string> = {
  starter: 'Signature',
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  special: 'Special',
};

const RELIC_RARITY_LABEL: Record<RelicRarity, string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
};

const CODEX_STATE_LABEL: Record<CodexState, string> = {
  owned: 'Owned',
  seen: 'Seen',
  unknown: 'Unknown',
};

const CODEX_FILTERS: Array<{ id: CodexFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'owned', label: 'Owned' },
  { id: 'seen', label: 'Seen' },
  { id: 'unknown', label: 'Unknown' },
];

const ELEMENT_FILTERS: Array<{ id: ElementFilter; label: string }> = [
  { id: 'all', label: 'All elements' },
  ...ELEMENT_ORDER.map((element) => ({ id: element, label: ELEMENT_INFO[element].label })),
  { id: 'none', label: 'Neutral' },
];

const CARD_IDS: string[] = Object.keys(CARDS);
const RELIC_IDS: string[] = ALL_RELIC_IDS;

function codexState(owned: Set<string>, seen: Set<string>, id: string): CodexState {
  if (owned.has(id)) return 'owned';
  if (seen.has(id)) return 'seen';
  return 'unknown';
}

function cardHasUpgrade(def: CardDef): boolean {
  return Boolean(def.upgradedText || def.upgradedCost !== undefined || def.upgradedEffects);
}

const EMPTY_RECORD: StarterRecord = { runs: 0, wins: 0, bestScore: 0, bestFloor: 0 };

function statusFor(id: string, seen: Set<string>, caught: Set<string>): SpeciesStatus {
  const def = MONSTERS[id];
  if (!def) return 'unknown';
  if (def.role === 'starter') return 'partner';
  if (def.role === 'wild') {
    if (caught.has(id)) return 'caught';
    if (seen.has(id)) return 'seen';
    return 'unknown';
  }
  return seen.has(id) || caught.has(id) ? 'faced' : 'unknown';
}

function unknownCopy(id: string): string {
  const role = MONSTERS[id]?.role;
  if (role === 'wild') return 'Find this wildkin on the climb and catch it to fill in the page.';
  if (role === 'elite') return 'Face a trainer elite on the climb to record this wildkin.';
  if (role === 'boss') return 'Reach the crown of the Spire to face the Warden.';
  return 'Encounter this wildkin on the climb to fill in the page.';
}

function spriteBackground(id: string): CSSProperties | undefined {
  const def = MONSTERS[id];
  if (!def) return undefined;
  const info = ELEMENT_INFO[def.element];
  return { background: `radial-gradient(circle at 50% 42%, ${info.soft}, ${info.color}55 70%, transparent 94%)` };
}

/** UTC calendar date for a finished run timestamp. */
function formatFinishedDate(ms: number): string {
  if (!Number.isFinite(ms)) return '';
  const date = new Date(ms);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function dayWord(count: number): string {
  return count === 1 ? 'day' : 'days';
}

/**
 * Field Guide journal: every wildkin as a partner, caught, seen, or a mystery silhouette,
 * plus overall records, per-starter and per-Oath bests, best-by-seed, the climb log,
 * and Daily Spire streak, calendar, and history.
 */
export function FieldGuideModal({ meta, onClose, onReplay, runs = [], onSetTitle }: FieldGuideModalProps) {
  const [tab, setTab] = useState<Tab>('wildkin');
  const [selectedId, setSelectedId] = useState<string>(() => (MONSTERS[STARTER_IDS[0]] ? STARTER_IDS[0] : 'emberkit'));
  const [selectedCardId, setSelectedCardId] = useState<string>(() => CARD_IDS[0] ?? 'ember_pounce');
  const [selectedRelicId, setSelectedRelicId] = useState<string>(() => RELIC_IDS[0] ?? 'ember_charm');
  const [cardFilter, setCardFilter] = useState<CodexFilter>('all');
  const [cardElement, setCardElement] = useState<ElementFilter>('all');
  const [cardQuery, setCardQuery] = useState('');
  const [relicFilter, setRelicFilter] = useState<CodexFilter>('all');
  const [relicQuery, setRelicQuery] = useState('');
  const detailRef = useRef<HTMLElement>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyErrorId, setCopyErrorId] = useState<string | null>(null);
  const [recapEntryId, setRecapEntryId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const seenSet = useMemo(() => new Set([...(meta.seenSpecies ?? []), ...(meta.caughtSpecies ?? [])]), [meta.seenSpecies, meta.caughtSpecies]);
  const caughtSet = useMemo(() => new Set(meta.caughtSpecies ?? []), [meta.caughtSpecies]);

  const ownedCards = useMemo(() => {
    const set = new Set<string>();
    for (const run of runs) for (const card of run.deck ?? []) set.add(card.cardId);
    return set;
  }, [runs]);
  const ownedRelics = useMemo(() => {
    const set = new Set<string>();
    for (const run of runs) for (const id of run.relics ?? []) set.add(id);
    return set;
  }, [runs]);
  const seenCardSet = useMemo(() => new Set([...(meta.seenCards ?? []), ...ownedCards]), [meta.seenCards, ownedCards]);
  const seenRelicSet = useMemo(() => new Set([...(meta.seenRelics ?? []), ...ownedRelics]), [meta.seenRelics, ownedRelics]);

  const cardStateCounts = useMemo(() => {
    const counts: Record<CodexState, number> = { owned: 0, seen: 0, unknown: 0 };
    for (const id of CARD_IDS) counts[codexState(ownedCards, seenCardSet, id)] += 1;
    return counts;
  }, [ownedCards, seenCardSet]);
  const relicStateCounts = useMemo(() => {
    const counts: Record<CodexState, number> = { owned: 0, seen: 0, unknown: 0 };
    for (const id of RELIC_IDS) counts[codexState(ownedRelics, seenRelicSet, id)] += 1;
    return counts;
  }, [ownedRelics, seenRelicSet]);

  const filteredCardIds = useMemo(() => {
    const query = cardQuery.trim().toLowerCase();
    return CARD_IDS.filter((id) => {
      const def = CARDS[id];
      const state = codexState(ownedCards, seenCardSet, id);
      if (cardFilter !== 'all' && state !== cardFilter) return false;
      if (cardElement !== 'all' && def.element !== cardElement) return false;
      if (!query) return true;
      if (state === 'unknown') return 'unknown card'.includes(query);
      return (
        def.name.toLowerCase().includes(query) ||
        def.text.toLowerCase().includes(query) ||
        ELEMENT_INFO[def.element].label.toLowerCase().includes(query)
      );
    });
  }, [cardFilter, cardElement, cardQuery, ownedCards, seenCardSet]);

  const filteredRelicIds = useMemo(() => {
    const query = relicQuery.trim().toLowerCase();
    return RELIC_IDS.filter((id) => {
      const def = RELICS[id];
      const state = codexState(ownedRelics, seenRelicSet, id);
      if (relicFilter !== 'all' && state !== relicFilter) return false;
      if (!query) return true;
      if (state === 'unknown') return 'unknown held item'.includes(query);
      return (
        def.name.toLowerCase().includes(query) ||
        def.description.toLowerCase().includes(query) ||
        def.flavor.toLowerCase().includes(query)
      );
    });
  }, [relicFilter, relicQuery, ownedRelics, seenRelicSet]);

  const selectedCardDef = CARDS[selectedCardId] ?? CARDS[CARD_IDS[0]];
  const selectedCardState = selectedCardDef ? codexState(ownedCards, seenCardSet, selectedCardDef.id) : 'unknown';
  const selectedCardCopies = selectedCardDef
    ? runs.reduce((total, run) => total + (run.deck ?? []).filter((card) => card.cardId === selectedCardDef.id).length, 0)
    : 0;
  const selectedCardStats = selectedCardDef ? getCardStats(selectedCardDef, false) : null;
  const selectedCardUpgradedStats = selectedCardDef ? getCardStats(selectedCardDef, true) : null;
  const selectedCardInfo = selectedCardDef ? ELEMENT_INFO[selectedCardDef.element] : ELEMENT_INFO.none;
  const selectedCardHasUpgrade = selectedCardDef ? cardHasUpgrade(selectedCardDef) : false;
  const selectedRelicDef = RELICS[selectedRelicId] ?? RELICS[RELIC_IDS[0]];
  const selectedRelicState = selectedRelicDef ? codexState(ownedRelics, seenRelicSet, selectedRelicDef.id) : 'unknown';
  const selectedRelicCopies = selectedRelicDef
    ? runs.reduce((total, run) => total + ((run.relics ?? []).includes(selectedRelicDef.id) ? 1 : 0), 0)
    : 0;

  const statuses = useMemo(() => {
    const map: Record<string, SpeciesStatus> = {};
    for (const id of ALL_IDS) map[id] = statusFor(id, seenSet, caughtSet);
    return map;
  }, [seenSet, caughtSet]);
  const bondRoadmap = useMemo(() => getBondRoadmap(meta.bonds), [meta.bonds]);

  const totalCount = ALL_IDS.length;
  const seenCount = ALL_IDS.filter((id) => statuses[id] !== 'unknown').length;
  const caughtWildCount = WILD_IDS.filter((id) => caughtSet.has(id)).length;
  const wildTotal = WILD_IDS.length;

  const selectedDef = MONSTERS[selectedId] ?? MONSTERS[STARTER_IDS[0]] ?? MONSTERS.emberkit;
  const selectedStatus = selectedDef ? statuses[selectedDef.id] ?? statusFor(selectedDef.id, seenSet, caughtSet) : 'unknown';
  const selectedKnown = selectedStatus !== 'unknown';
  const selectedInfo = selectedDef ? ELEMENT_INFO[selectedDef.element] : ELEMENT_INFO.none;
  const selectedBondable = isBondableSpecies(selectedDef.id);
  const selectedBond = getBondProgress(selectedBondable ? meta.bonds?.[selectedDef.id] ?? 0 : 0);
  const selectedBondPct = selectedBond.maxLevel
    ? 100
    : Math.max(0, Math.min(100, Math.round((selectedBond.current / Math.max(1, selectedBond.next ?? 1)) * 100)));
  const selectedBattleNotes = getBattleNotes(selectedDef.id);
  const selectedFindLines = getWhereToFind(selectedDef.id);
  const selectedPerk = selectedKnown ? getSpeciesPerk(selectedDef.id) : null;
  const selectedIsFoe = selectedDef.role === 'elite' || selectedDef.role === 'boss';

  const switchTab = (next: Tab) => {
    if (next !== tab) {
      sfx.play('click');
      setTab(next);
    }
  };

  const scrollToDetail = () => {
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 820px)').matches
    ) {
      window.requestAnimationFrame(() => {
        detailRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
    }
  };

  const pickSpecies = (id: string) => {
    if (id !== selectedDef.id) {
      sfx.play('select');
      setSelectedId(id);
    }
    scrollToDetail();
  };

  const pickCard = (id: string) => {
    if (id !== selectedCardDef?.id) {
      sfx.play('select');
      setSelectedCardId(id);
    }
    scrollToDetail();
  };

  const pickRelic = (id: string) => {
    if (id !== selectedRelicDef?.id) {
      sfx.play('select');
      setSelectedRelicId(id);
    }
    scrollToDetail();
  };

  const openSpeciesFromBonds = (id: string) => {
    sfx.play('select');
    setSelectedId(id);
    setTab('wildkin');
    scrollToDetail();
  };

  /* ----------------------------- Records ---------------------------- */
  const unlockedOath = Math.max(0, Math.min(MAX_OATH, Math.floor(meta.oathUnlocked ?? 0)));
  const activeRules = getActiveOathRules(unlockedOath);
  const nextRule = OATH_RULES.find((rule) => rule.rank > unlockedOath);
  const starterRows = STARTER_IDS.filter((id) => MONSTERS[id]).map((id) => ({
    id,
    def: MONSTERS[id],
    unlocked: (meta.unlockedStarters ?? []).includes(id),
    record: (meta.starterRecords ?? {})[id] ?? EMPTY_RECORD,
  }));
  const dailyResults = meta.dailyResults ?? {};
  const dailyRows = Object.values(dailyResults)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 7);
  const todayKey = getUtcDateKey();
  const dailyStreak = getDailyStreak(dailyResults, todayKey);
  const dailyCalendar = getDailyCalendar(dailyResults, todayKey, 14);

  const unlockedMilestoneCount = MILESTONES.filter((item) => meta.milestones?.[item.id] !== undefined).length;
  const equippedTitle = getEquippedTitle(meta);

  const oathRows = Array.from({ length: MAX_OATH + 1 }, (_, rank) => ({
    rank,
    label: rank === 0 ? 'No Oath' : `Oath ${oathRoman(rank)}`,
    shortLabel: rank === 0 ? 'No Oath' : oathRoman(rank),
    unlocked: rank <= unlockedOath,
    record: (meta.oathRecords ?? {})[String(rank)] ?? EMPTY_RECORD,
  }));

  const seedRows = Object.values(meta.seedRecords ?? {})
    .slice()
    .sort((a, b) => b.score - a.score || b.at - a.at || b.seed - a.seed)
    .slice(0, 10);

  const runHistory = (meta.runHistory ?? [])
    .slice()
    .sort((a, b) => b.finishedAt - a.finishedAt)
    .slice(0, 30);
  const recapEntry = recapEntryId ? runHistory.find((entry) => entry.id === recapEntryId) ?? null : null;

  const copyEntry = async (entry: RunLogEntry): Promise<void> => {
    const text = formatRunLogShareText(entry);
    let ok = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.top = '0';
        area.style.left = '0';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.focus();
        area.select();
        ok = document.execCommand('copy');
        document.body.removeChild(area);
      } catch {
        ok = false;
      }
    }
    sfx.play(ok ? 'click' : 'error');
    setCopiedId(ok ? entry.id : null);
    setCopyErrorId(ok ? null : entry.id);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedId(null);
      setCopyErrorId(null);
    }, 2000);
  };

  return (
    <>
    <Modal title="Field Guide" onClose={onClose} className="modal-panel--field-guide">
      <div className="fg">
        <div className="fg-top">
          <div className="fg-tabs" role="tablist" aria-label="Field Guide sections">
            <button
              type="button"
              role="tab"
              id="fg-tab-wildkin"
              aria-selected={tab === 'wildkin'}
              aria-controls="fg-panel-wildkin"
              className={`fg-tab ${tab === 'wildkin' ? 'is-active' : ''}`}
              onClick={() => switchTab('wildkin')}
            >
              <PawPrint size={16} aria-hidden="true" /> Wildkin
              <span className="fg-tab__count">
                {seenCount}/{totalCount}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              id="fg-tab-bonds"
              aria-selected={tab === 'bonds'}
              aria-controls="fg-panel-bonds"
              className={`fg-tab ${tab === 'bonds' ? 'is-active' : ''}`}
              onClick={() => switchTab('bonds')}
            >
              <Sparkles size={16} aria-hidden="true" /> Bonds
              <span className="fg-tab__count">
                {bondRoadmap.bondedCount}/{bondRoadmap.total}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              id="fg-tab-cards"
              aria-selected={tab === 'cards'}
              aria-controls="fg-panel-cards"
              className={`fg-tab ${tab === 'cards' ? 'is-active' : ''}`}
              onClick={() => switchTab('cards')}
            >
              <BookOpen size={16} aria-hidden="true" /> Cards
              <span className="fg-tab__count">
                {cardStateCounts.owned + cardStateCounts.seen}/{CARD_IDS.length}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              id="fg-tab-relics"
              aria-selected={tab === 'relics'}
              aria-controls="fg-panel-relics"
              className={`fg-tab ${tab === 'relics' ? 'is-active' : ''}`}
              onClick={() => switchTab('relics')}
            >
              <Package size={16} aria-hidden="true" /> Held Items
              <span className="fg-tab__count">
                {relicStateCounts.owned + relicStateCounts.seen}/{RELIC_IDS.length}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              id="fg-tab-milestones"
              aria-selected={tab === 'milestones'}
              aria-controls="fg-panel-milestones"
              className={`fg-tab ${tab === 'milestones' ? 'is-active' : ''}`}
              onClick={() => switchTab('milestones')}
            >
              <Sparkles size={16} aria-hidden="true" /> Milestones
              <span className="fg-tab__count">
                {unlockedMilestoneCount}/{MILESTONES.length}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              id="fg-tab-records"
              aria-selected={tab === 'records'}
              aria-controls="fg-panel-records"
              className={`fg-tab ${tab === 'records' ? 'is-active' : ''}`}
              onClick={() => switchTab('records')}
            >
              <Trophy size={16} aria-hidden="true" /> Records
            </button>
          </div>

          {tab === 'wildkin' ? (
            <div className="fg-progress" aria-label="Field Guide progress">
              <span className="fg-progress__pill">
                <Check size={13} aria-hidden="true" /> Caught <strong>{caughtWildCount}</strong> / {wildTotal} wild wildkin
              </span>
              <span className="fg-progress__pill">
                <Eye size={13} aria-hidden="true" /> Seen <strong>{seenCount}</strong> / {totalCount}
              </span>
            </div>
          ) : tab === 'bonds' ? (
            <div className="fg-progress" aria-label="Bond progress">
              <span className="fg-progress__pill">
                <Sparkles size={13} aria-hidden="true" /> Bonded or higher <strong>{bondRoadmap.bondedCount}</strong> / {bondRoadmap.total}
              </span>
              <span className="fg-progress__pill">
                <Star size={13} aria-hidden="true" /> Ascended <strong>{bondRoadmap.ascendedCount}</strong> / {bondRoadmap.total}
              </span>
            </div>
          ) : tab === 'cards' ? (
            <div className="fg-progress" aria-label="Card codex progress">
              <span className="fg-progress__pill">
                <Check size={13} aria-hidden="true" /> Owned <strong>{cardStateCounts.owned}</strong> / {CARD_IDS.length} cards
              </span>
              <span className="fg-progress__pill">
                <Eye size={13} aria-hidden="true" /> Seen <strong>{cardStateCounts.owned + cardStateCounts.seen}</strong> / {CARD_IDS.length}
              </span>
            </div>
          ) : tab === 'relics' ? (
            <div className="fg-progress" aria-label="Held item codex progress">
              <span className="fg-progress__pill">
                <Check size={13} aria-hidden="true" /> Owned <strong>{relicStateCounts.owned}</strong> / {RELIC_IDS.length} items
              </span>
              <span className="fg-progress__pill">
                <Eye size={13} aria-hidden="true" /> Seen <strong>{relicStateCounts.owned + relicStateCounts.seen}</strong> / {RELIC_IDS.length}
              </span>
            </div>
          ) : tab === 'milestones' ? (
            <p className="fg-top__caption">
              {unlockedMilestoneCount} / {MILESTONES.length} milestones unlocked · Profile titles are cosmetic
            </p>
          ) : (
            <p className="fg-top__caption">Records, Oath ranks, and Daily Spire results</p>
          )}
        </div>

        {tab === 'wildkin' ? (
          <div
            className="fg-panel"
            id="fg-panel-wildkin"
            role="tabpanel"
            aria-labelledby="fg-tab-wildkin"
          >
            <div className="fg-grid">
              {GROUPS.map((group) => (
                <section className="fg-group" key={group.key} aria-label={group.title}>
                  <h3 className="fg-group__title">
                    {group.title} <span>{group.caption}</span>
                  </h3>
                  <div className="fg-list">
                    {group.ids
                      .filter((id) => MONSTERS[id])
                      .map((id) => {
                        const def = MONSTERS[id];
                        const status = statuses[id] ?? 'unknown';
                        const known = status !== 'unknown';
                        const info = ELEMENT_INFO[def.element];
                        const selected = id === selectedDef.id;
                        const bondLevel = known && isBondableSpecies(id) ? getBondLevel(meta.bonds?.[id] ?? 0) : 0;
                        return (
                          <button
                            key={id}
                            type="button"
                            data-species-id={id}
                            data-status={status}
                            className={`fg-species ${selected ? 'is-selected' : ''} ${known ? 'is-known' : 'is-unknown'}`}
                            onClick={() => pickSpecies(id)}
                            aria-pressed={selected}
                            aria-label={`${known ? def.name : 'Unknown wildkin'}, ${info.label}, ${STATUS_LABEL[status]}`}
                          >
                            <span className="fg-species__art" style={known ? spriteBackground(id) : undefined} aria-hidden="true">
                              <MonsterArt monsterId={id} evolved={bondLevel >= BOND_EVOLVED_LEVEL} />
                            </span>
                            <span className="fg-species__text">
                              <strong>{known ? def.name : '???'}</strong>
                              <span className="fg-species__meta">
                                <ElementIcon element={def.element} /> {STATUS_LABEL[status]}
                              </span>
                              {bondLevel > 0 ? (
                                <span className="fg-species__bond">
                                  <Sparkles size={9} aria-hidden="true" /> Bond Lv {bondLevel}
                                </span>
                              ) : null}
                            </span>
                            {status === 'caught' ? (
                              <span className="fg-species__tick" aria-hidden="true">
                                <Check size={11} strokeWidth={3.3} />
                              </span>
                            ) : null}
                            {status === 'partner' ? (
                              <span className="fg-species__tick fg-species__tick--partner" aria-hidden="true">
                                <Sparkles size={10} strokeWidth={2.8} />
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                  </div>
                </section>
              ))}
            </div>

            <aside className="fg-detail paper" ref={detailRef} aria-live="polite" aria-label="Wildkin entry">
              <div className="fg-detail__hero">
                <div
                  className={`fg-detail__art ${selectedKnown && selectedBond.evolved ? 'fg-detail__art--ascended' : ''}`}
                  style={selectedKnown ? spriteBackground(selectedDef.id) : undefined}
                  aria-hidden="true"
                >
                  <MonsterArt
                    monsterId={selectedDef.id}
                    className={selectedKnown ? undefined : 'fg-silhouette'}
                    evolved={selectedKnown && selectedBond.evolved}
                  />
                </div>
                <div className="fg-detail__head">
                  <span className="label fg-detail__label">{selectedKnown ? ROLE_LABEL[selectedDef.role] : 'Unknown wildkin'}</span>
                  <h3>{selectedKnown ? selectedDef.name : '???'}</h3>
                  <p className="fg-detail__title">{selectedKnown ? selectedDef.title : 'Entry not yet discovered'}</p>
                  <div className="fg-detail__chips">
                    <span className="fg-el" style={{ background: selectedInfo.soft, borderColor: selectedInfo.color }}>
                      <ElementIcon element={selectedDef.element} /> {selectedInfo.label}
                    </span>
                    {selectedKnown ? (
                      <span className={`fg-status fg-status--${selectedStatus}`}>{STATUS_LABEL[selectedStatus]}</span>
                    ) : (
                      <span className="fg-status fg-status--unknown">
                        <Lock size={11} aria-hidden="true" /> Unseen
                      </span>
                    )}
                    {selectedKnown && selectedBond.evolved ? (
                      <span className="fg-status fg-status--evolved">
                        <Sparkles size={11} aria-hidden="true" /> Ascended
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              {selectedKnown ? (
                <>
                  <p className="fg-detail__flavor">{selectedDef.flavor}</p>

                  {selectedPerk ? (
                    <section className="species-perk-card" aria-label={`Signature perk for ${selectedDef.name}`}>
                      <h4 className="fg-info-title fg-info-title--small">
                        <Sparkles size={13} aria-hidden="true" /> Signature perk
                      </h4>
                      <strong>{selectedPerk.name}</strong>
                      <p>{selectedPerk.description}</p>
                    </section>
                  ) : null}

                  {selectedBondable ? (
                    <div className="fg-bond" aria-label={`Bond with ${selectedDef.name}`}>
                      <div className="fg-bond__head">
                        <span className="label">Bond</span>
                        <strong>{selectedBond.levelName}</strong>
                        <span className="fg-bond__pts">
                          {selectedBond.maxLevel
                            ? `${selectedBond.points} bond points · max level`
                            : `${selectedBond.current} / ${selectedBond.next} to next level`}
                        </span>
                      </div>
                      <div
                        className="fg-bond__bar"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={selectedBond.maxLevel ? 1 : selectedBond.next ?? 1}
                        aria-valuenow={selectedBond.maxLevel ? 1 : selectedBond.current}
                        aria-label={`${selectedDef.name} bond progress`}
                      >
                        <span style={{ width: `${selectedBondPct}%` }} />
                      </div>
                      <p className="fg-bond__desc">{BOND_LEVEL_DESCRIPTIONS[selectedBond.level]}</p>
                      <ul className="fg-bond__perks">
                        <li className={selectedBond.improvedCards ? 'is-met' : ''}>
                          <span className="fg-bond__perk-mark" aria-hidden="true">
                            {selectedBond.improvedCards ? <Check size={11} strokeWidth={3.2} /> : <Lock size={10} />}
                          </span>
                          <span>
                            <strong>Improved signature cards</strong> — at Bond Lv {BOND_CARD_LEVEL} ({BOND_THRESHOLDS[BOND_CARD_LEVEL]} points), this species’ signature cards start upgraded.
                          </span>
                        </li>
                        <li className={selectedBond.evolved ? 'is-met' : ''}>
                          <span className="fg-bond__perk-mark" aria-hidden="true">
                            {selectedBond.evolved ? <Check size={11} strokeWidth={3.2} /> : <Lock size={10} />}
                          </span>
                          <span>
                            <strong>{getEvolvedMonsterName(selectedDef)}</strong> — at Bond Lv {BOND_EVOLVED_LEVEL} ({BOND_THRESHOLDS[BOND_EVOLVED_LEVEL]} points), unlocks an evolved look.
                          </span>
                        </li>
                      </ul>
                    </div>
                  ) : null}

                  {selectedDef.signatureCards.length > 0 ? (
                    <div className="fg-detail__cards">
                      <div className="fg-detail__cards-head">
                        <span className="label">Signature cards</span>
                        {selectedBond.improvedCards ? (
                          <span className="fg-detail__note fg-detail__note--bond">
                            <Sparkles size={11} aria-hidden="true" /> Bond bonus: shown upgraded.
                          </span>
                        ) : selectedStatus === 'seen' ? (
                          <span className="fg-detail__note">Catch it to add these cards to your deck.</span>
                        ) : selectedStatus === 'partner' ? (
                          <span className="fg-detail__note">In this starter’s opening deck.</span>
                        ) : null}
                      </div>
                      <div className="fg-cards">
                        {selectedDef.signatureCards.map((cardId) => (
                          <div key={cardId} className="fg-cards__item">
                            <CardView cardId={cardId} upgraded={selectedBond.improvedCards} />
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="fg-detail__note fg-detail__note--block">
                      {selectedDef.role === 'boss'
                        ? 'Grove Wardens cannot be caught.'
                        : 'Trainer partners and Grove Wardens cannot be caught.'}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <p className="fg-detail__flavor fg-detail__flavor--unknown">{unknownCopy(selectedDef.id)}</p>
                </>
              )}

              {selectedFindLines.length > 0 ? (
                <section className="fg-find" aria-label="Where to find">
                  <h4 className="fg-info-title fg-info-title--small">
                    <MapPin size={13} aria-hidden="true" /> Where to find
                  </h4>
                  <ul className="fg-find__list">
                    {selectedFindLines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {selectedIsFoe ? (
                selectedKnown && selectedBattleNotes ? (
                  <section className="fg-notes" aria-label="Battle notes">
                    <h4 className="fg-info-title">
                      <Swords size={14} aria-hidden="true" /> Battle notes
                    </h4>
                    <div className="fg-notes__trait">
                      <span className="label">Battle habit</span>
                      <strong>{selectedBattleNotes.trait.name}</strong>
                      <p>{selectedBattleNotes.trait.description}</p>
                    </div>
                    <dl className="fg-notes__matchups">
                      <div>
                        <dt>Weak to</dt>
                        <dd>
                          {selectedBattleNotes.weakTo.map((element) => {
                            const elementInfo = ELEMENT_INFO[element];
                            return (
                              <span
                                key={element}
                                className="fg-el fg-el--sm"
                                style={{ background: elementInfo.soft, borderColor: elementInfo.color }}
                              >
                                <ElementIcon element={element} /> {elementInfo.label}
                              </span>
                            );
                          })}
                        </dd>
                      </div>
                      <div>
                        <dt>Strong against</dt>
                        <dd>
                          {selectedBattleNotes.strongAgainst.map((element) => {
                            const elementInfo = ELEMENT_INFO[element];
                            return (
                              <span
                                key={element}
                                className="fg-el fg-el--sm"
                                style={{ background: elementInfo.soft, borderColor: elementInfo.color }}
                              >
                                <ElementIcon element={element} /> {elementInfo.label}
                              </span>
                            );
                          })}
                        </dd>
                      </div>
                    </dl>
                    <div className="fg-notes__moves-head">
                      <span className="label">Moves</span>
                      <span className="fg-notes__scale">Base values. Numbers rise on higher floors and Summit legs.</span>
                    </div>
                    <ol className="fg-notes__moves">
                      {selectedBattleNotes.moves.map((move) => (
                        <li key={move.id}>
                          <div className="fg-notes__move-top">
                            <strong>{move.name}</strong>
                            <span>{move.summary}</span>
                          </div>
                          {move.description ? <p>{move.description}</p> : null}
                        </li>
                      ))}
                    </ol>
                    {selectedBattleNotes.enrageLine ? (
                      <p className="fg-notes__enrage">
                        <Flame size={12} aria-hidden="true" /> {selectedBattleNotes.enrageLine}
                      </p>
                    ) : null}
                    {selectedBattleNotes.summitNote ? (
                      <p className="fg-notes__extra">{selectedBattleNotes.summitNote}</p>
                    ) : null}
                  </section>
                ) : (
                  <section className="fg-notes fg-notes--locked" aria-label="Battle notes">
                    <h4 className="fg-info-title fg-info-title--small">
                      <Lock size={12} aria-hidden="true" /> Battle notes
                    </h4>
                    <p>Face this wildkin in battle to unlock its battle notes.</p>
                  </section>
                )
              ) : null}
            </aside>
          </div>
        ) : tab === 'bonds' ? (
          <div className="fg-bonds" id="fg-panel-bonds" role="tabpanel" aria-labelledby="fg-tab-bonds">
            <section className="fg-bonds__summary paper" aria-label="Bond overview">
              <div className="fg-record-head">
                <span className="fg-record-icon" aria-hidden="true">
                  <Sparkles size={18} />
                </span>
                <div>
                  <h3>Bond overview</h3>
                  <p>
                    Every catchable wildkin earns bond points. Bond Lv 2 (Bonded) starts its signature cards upgraded in future
                    runs; for starters it also unlocks the alternate deck. Bond Lv 3 (Ascended) unlocks its evolved look.
                  </p>
                </div>
              </div>
              <p className="fg-bonds__note">
                Bond grows when your party plays signature cards, wins battles, completes Wildkin requests and rests at Wildkin
                Nests. Trainer elites and Grove Wardens cannot be caught, so they have no bond.
              </p>
            </section>
            {[
              { key: 'starters', title: 'Starters', caption: 'Bonded also unlocks the alternate deck', rows: bondRoadmap.starters },
              { key: 'wild', title: 'Wild wildkin', caption: 'Catch to recruit', rows: bondRoadmap.wilds },
            ].map((group) => (
              <section className="fg-bonds__group" key={group.key} aria-label={group.title}>
                <h3 className="fg-group__title">
                  {group.title} <span>{group.caption}</span>
                </h3>
                <div className="fg-bond-list">
                  {group.rows.map((row) => {
                    const known = statuses[row.speciesId] !== 'unknown';
                    const info = ELEMENT_INFO[row.species.element];
                    const pct = row.progress.maxLevel
                      ? 100
                      : Math.max(0, Math.min(100, Math.round((row.progress.current / Math.max(1, row.progress.next ?? 1)) * 100)));
                    const levelText = `Bond Lv ${row.progress.level} · ${row.progress.levelName}`;
                    return (
                      <button
                        key={row.speciesId}
                        type="button"
                        className={`fg-bond-row ${known ? '' : 'is-unknown'}`}
                        data-bond-species={row.speciesId}
                        data-bond-level={row.progress.level}
                        data-known={known ? 'true' : 'false'}
                        aria-label={`${known ? row.species.name : 'Unknown wildkin'}, ${levelText}. ${row.nextUnlock} Open ${known ? row.species.name : 'this entry'}.`}
                        onClick={() => openSpeciesFromBonds(row.speciesId)}
                      >
                        <span
                          className="fg-bond-row__art"
                          style={known ? spriteBackground(row.speciesId) : undefined}
                          aria-hidden="true"
                        >
                          <MonsterArt
                            monsterId={row.speciesId}
                            className={known ? undefined : 'fg-silhouette'}
                            evolved={known && row.progress.evolved}
                          />
                        </span>
                        <span className="fg-bond-row__body">
                          <span className="fg-bond-row__top">
                            <strong>{known ? row.species.name : '???'}</strong>
                            {known ? (
                              <span className="fg-bond-row__el" style={{ background: info.soft, borderColor: info.color }}>
                                <ElementIcon element={row.species.element} /> {info.label}
                              </span>
                            ) : (
                              <span className="fg-bond-row__el fg-bond-row__el--unknown">
                                <Lock size={10} aria-hidden="true" /> Unmet
                              </span>
                            )}
                            <span className="fg-bond-row__level">{levelText}</span>
                          </span>
                          <span className="fg-bond-row__bar" aria-hidden="true">
                            <span style={{ width: `${pct}%` }} />
                          </span>
                          <span className="fg-bond-row__next">{row.nextUnlock}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        ) : tab === 'records' ? (
          <div className="fg-records" id="fg-panel-records" role="tabpanel" aria-labelledby="fg-tab-records">
            <div className="fg-stats" aria-label="Overall records">
              <div className="fg-stat">
                <Trophy size={16} aria-hidden="true" />
                <span>Best score</span>
                <strong>{meta.bestScore.toLocaleString()}</strong>
              </div>
              <div className="fg-stat">
                <Crown size={16} aria-hidden="true" />
                <span>Runs won</span>
                <strong>
                  {meta.runsWon} <small>/ {meta.runsPlayed}</small>
                </strong>
              </div>
              <div className="fg-stat">
                <Footprints size={16} aria-hidden="true" />
                <span>Deepest floor</span>
                <strong>{meta.highestFloor}</strong>
              </div>
              <div className="fg-stat">
                <Mountain size={16} aria-hidden="true" />
                <span>Best Summit floor</span>
                <strong>{meta.bestSummitFloor > 0 ? meta.bestSummitFloor : '—'}</strong>
              </div>
              <div className="fg-stat">
                <PawPrint size={16} aria-hidden="true" />
                <span>Wildkin caught</span>
                <strong>{meta.totalCaught}</strong>
              </div>
              <div className="fg-stat">
                <Flame size={16} aria-hidden="true" />
                <span>Warden’s Oath</span>
                <strong>{unlockedOath > 0 ? oathLabel(unlockedOath) : 'None'}</strong>
              </div>
              <div className="fg-stat">
                <CalendarDays size={16} aria-hidden="true" />
                <span>Daily streak</span>
                <strong>
                  {dailyStreak.current} <small>{dayWord(dailyStreak.current)}</small>
                </strong>
              </div>
            </div>

            <section className="fg-record-card paper" aria-label="Warden's Oath progress">
              <div className="fg-record-head">
                <span className="fg-record-icon" aria-hidden="true">
                  <Flame size={18} />
                </span>
                <div>
                  <h3>Warden’s Oath</h3>
                  <p>
                    {unlockedOath > 0
                      ? `${oathLabel(unlockedOath)} unlocked. Pick a rank on the title screen before a new climb. Each rank adds one rule.`
                      : 'No Oath ranks unlocked yet. Defeat a Grove Warden to unlock the first rank.'}
                  </p>
                </div>
              </div>
              {activeRules.length > 0 ? (
                <ul className="fg-oath-list">
                  {activeRules.map((rule) => (
                    <li key={rule.rank}>
                      <span className="fg-oath-rank" aria-hidden="true">
                        {oathRoman(rule.rank)}
                      </span>
                      <div>
                        <strong>{rule.name}</strong>
                        <span>{rule.description}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : nextRule ? (
                <p className="fg-record-note">
                  Next unlock: <strong>Oath I · {nextRule.name}</strong> — {nextRule.description}
                </p>
              ) : null}
              <div className="fg-subhead">
                <h4>Records by Oath rank</h4>
                <p>Each rank keeps its own best score and deepest floor.</p>
              </div>
              <div className="fg-oath-table-wrap">
                <table className="fg-oath-table">
                  <caption className="sr-only">Best results for each Warden’s Oath rank</caption>
                  <thead>
                    <tr>
                      <th scope="col">Rank</th>
                      <th scope="col">Runs</th>
                      <th scope="col">Wins</th>
                      <th scope="col">Best score</th>
                      <th scope="col">Best floor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {oathRows.map((row) => {
                      const played = row.record.runs > 0;
                      return (
                        <tr
                          key={row.rank}
                          className={`${played ? 'is-played' : ''} ${row.unlocked ? '' : 'is-locked'}`}
                          data-oath-rank={row.rank}
                        >
                          <th scope="row">
                            <span className="fg-oath-badge" aria-hidden="true">
                              {row.rank === 0 ? '–' : oathRoman(row.rank)}
                            </span>
                            <span className="fg-oath-name">
                              {row.label}
                              {!row.unlocked ? (
                                <small title="Locked">
                                  <Lock size={10} aria-hidden="true" /> Locked
                                </small>
                              ) : null}
                            </span>
                          </th>
                          <td>{row.record.runs}</td>
                          <td>{row.record.wins}</td>
                          <td>{played ? row.record.bestScore.toLocaleString() : '—'}</td>
                          <td>{played ? row.record.bestFloor : '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="fg-record-card fg-record-card--plain" aria-label="Starter records">
              <div className="fg-record-head">
                <span className="fg-record-icon" aria-hidden="true">
                  <Star size={18} />
                </span>
                <div>
                  <h3>Starter records</h3>
                  <p>Best results for each starter wildkin.</p>
                </div>
              </div>
              <div className="fg-starters">
                {starterRows.map(({ id, def, unlocked, record }) =>
                  unlocked ? (
                    <article className="fg-starter paper" key={id} data-starter-id={id}>
                      <div className="fg-starter__top">
                        <span className="fg-starter__art" style={spriteBackground(id)} aria-hidden="true">
                          <MonsterArt monsterId={id} />
                        </span>
                        <div className="fg-starter__who">
                          <strong>{def.name}</strong>
                          <span className="fg-starter__meta">
                            <ElementIcon element={def.element} /> {ELEMENT_INFO[def.element].label}
                          </span>
                        </div>
                      </div>
                      <dl className="fg-starter__stats">
                        <div>
                          <dt>Runs</dt>
                          <dd>{record.runs}</dd>
                        </div>
                        <div>
                          <dt>Wins</dt>
                          <dd>{record.wins}</dd>
                        </div>
                        <div>
                          <dt>Best score</dt>
                          <dd>{record.bestScore.toLocaleString()}</dd>
                        </div>
                        <div>
                          <dt>Best floor</dt>
                          <dd>{record.bestFloor}</dd>
                        </div>
                      </dl>
                    </article>
                  ) : (
                    <article className="fg-starter fg-starter--locked" key={id} data-starter-id={id}>
                      <div className="fg-starter__top">
                        <span className="fg-starter__art fg-starter__art--locked" aria-hidden="true">
                          <Lock size={18} />
                        </span>
                        <div className="fg-starter__who">
                          <strong>{def.name}</strong>
                          <span className="fg-starter__meta">Locked</span>
                        </div>
                      </div>
                      <p className="fg-starter__lock">Defeat a Grove Warden to unlock this starter.</p>
                    </article>
                  ),
                )}
              </div>
            </section>

            <section className="fg-record-card fg-record-card--plain" aria-label="Best results by seed">
              <div className="fg-record-head">
                <span className="fg-record-icon" aria-hidden="true">
                  <Hash size={18} />
                </span>
                <div>
                  <h3>Best by seed</h3>
                  <p>Your best result for each seed code. Replay any seed from the climb log or the title screen.</p>
                </div>
              </div>
              {seedRows.length > 0 ? (
                <ul className="fg-seed-list">
                  {seedRows.map((record) => {
                    const def = MONSTERS[record.starterId];
                    const starterName = def?.name ?? record.starterId;
                    const outcome = record.won
                      ? record.floor > 13
                        ? `Warden down · Floor ${record.floor}`
                        : 'Won'
                      : `Floor ${record.floor}`;
                    return (
                      <li key={record.seed}>
                        <span className="fg-seed-code">#{formatSeed(record.seed)}</span>
                        <span className="fg-seed-who">
                          {starterName} · {record.oath > 0 ? oathLabel(record.oath) : 'No Oath'}
                        </span>
                        <span className={`fg-seed-outcome ${record.won ? 'is-won' : ''}`}>{outcome}</span>
                        <strong className="fg-seed-score">{record.score.toLocaleString()}</strong>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="fg-empty">No seeded results yet. Play a seeded run or the Daily Spire to start your seed list.</p>
              )}
            </section>

            <section className="fg-record-card fg-record-card--plain" aria-label="Climb log">
              <div className="fg-record-head">
                <span className="fg-record-icon" aria-hidden="true">
                  <History size={18} />
                </span>
                <div>
                  <h3>Climb log</h3>
                  <p>Your last 30 finished runs. Replay a seed or copy a result to share.</p>
                </div>
              </div>
              {runHistory.length > 0 ? (
                <ul className="fg-log">
                  {runHistory.map((entry) => {
                    const def = MONSTERS[entry.starterId];
                    const starterName = def?.name ?? entry.starterId;
                    const outcome = formatLogOutcome(entry);
                    const dateLabel = formatFinishedDate(entry.finishedAt);
                    const isCopied = copiedId === entry.id;
                    const entryChallenge = getChallenge(entry.challengeId);
                    const entryLoadout =
                      entry.starterLoadout === 'alternate' ? getStarterLoadout(entry.starterId, 'alternate') : null;
                    const isGauntletEntry = Boolean(entry.gauntlet);
                    const replayLabel = isGauntletEntry
                      ? `Replay gauntlet seed ${formatSeed(entry.seed)} with ${starterName}${
                          entryLoadout ? ` with the ${entryLoadout.name} deck` : ''
                        }`
                      : `Replay seed ${formatSeed(entry.seed)} with ${starterName}${
                          entry.oath > 0 ? ` at ${oathLabel(entry.oath)}` : ''
                        }${entryChallenge ? ` with ${entryChallenge.name}` : ''}${
                          entryLoadout ? ` with the ${entryLoadout.name} deck` : ''}`;
                    return (
                      <li key={entry.id} className="fg-log-row" data-run-id={entry.id}>
                        <span className="fg-log-row__art" style={spriteBackground(entry.starterId)} aria-hidden="true">
                          <MonsterArt monsterId={entry.starterId} />
                        </span>
                        <div className="fg-log-row__body">
                          <div className="fg-log-row__top">
                            <strong className="fg-log-row__name">{starterName}</strong>
                            <span className={`fg-log-row__outcome ${entry.won ? 'is-won' : ''}`}>{outcome}</span>
                            <strong className="fg-log-row__score">{entry.score.toLocaleString()} pts</strong>
                          </div>
                          <div className="fg-log-row__meta">
                            <span>
                              <Hash size={11} aria-hidden="true" /> Seed {formatSeed(entry.seed)}
                            </span>
                            {isGauntletEntry ? (
                              <span className="fg-log-tag fg-log-tag--gauntlet">
                                <Crown size={11} aria-hidden="true" /> Gauntlet
                                {entry.gauntletTimeMs !== undefined
                                  ? ` · ${formatGauntletTime(entry.gauntletTimeMs)}`
                                  : ` · ${Math.max(0, Math.min(GAUNTLET_ROUNDS, entry.floor))}/${GAUNTLET_ROUNDS}`}
                              </span>
                            ) : null}
                            {!isGauntletEntry && entry.oath > 0 ? (
                              <span>
                                <Crown size={11} aria-hidden="true" /> {oathLabel(entry.oath)}
                              </span>
                            ) : null}
                            {entry.isDaily && entry.dailyDate ? (
                              <span>
                                <CalendarDays size={11} aria-hidden="true" /> Daily {entry.dailyDate}
                              </span>
                            ) : null}
                            {entry.dailyArchive ? (
                              <span className="fg-log-tag fg-log-tag--archive">
                                <History size={11} aria-hidden="true" /> Daily archive
                              </span>
                            ) : entry.dailyPractice ? (
                              <span className="fg-log-tag">Practice</span>
                            ) : null}
                            {entryChallenge ? (
                              <span className="fg-log-tag">
                                <Trophy size={11} aria-hidden="true" /> {entryChallenge.name}
                              </span>
                            ) : null}
                            {entryLoadout ? (
                              <span className="fg-log-tag">{entryLoadout.name} deck</span>
                            ) : null}
                            {entry.assisted ? (
                              <span className="fg-log-tag fg-log-tag--assist">
                                <Heart size={11} aria-hidden="true" /> Assisted
                              </span>
                            ) : null}
                            <span>{dateLabel}</span>
                          </div>
                        </div>
                        <div className="fg-log-row__actions">
                          <button
                            type="button"
                            className="fg-log-btn fg-log-btn--recap"
                            onClick={() => {
                              sfx.play('click');
                              setRecapEntryId(entry.id);
                            }}
                            aria-label={`Open recap for seed ${formatSeed(entry.seed)} with ${starterName}`}
                          >
                            <BookOpen size={13} aria-hidden="true" /> Recap
                          </button>
                          <button
                            type="button"
                            className="fg-log-btn"
                            onClick={() => {
                              sfx.play('click');
                              onClose();
                              onReplay(
                                entry.starterId,
                                isGauntletEntry ? buildGauntletReplayOptions(entry) : buildReplayOptions(entry),
                              );
                            }}
                            aria-label={replayLabel}
                          >
                            <RotateCcw size={13} aria-hidden="true" /> Replay
                          </button>
                          <button
                            type="button"
                            className={`fg-log-btn ${isCopied ? 'is-copied' : ''}`}
                            onClick={() => {
                              void copyEntry(entry);
                            }}
                            aria-label={isCopied ? `Copied result for seed ${formatSeed(entry.seed)}` : `Copy result for seed ${formatSeed(entry.seed)}`}
                          >
                            {isCopied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                            {isCopied ? 'Copied!' : 'Copy'}
                          </button>
                        </div>
                        {copyErrorId === entry.id ? (
                          <span className="fg-log-row__error" role="alert">
                            Copy did not work. Your browser blocked clipboard access.
                          </span>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="fg-empty">
                  No finished runs yet. Finish or end a climb and it will appear here with its seed and score.
                </p>
              )}
            </section>

            <section className="fg-record-card fg-record-card--plain" aria-label="Daily Spire history">
              <div className="fg-record-head">
                <span className="fg-record-icon" aria-hidden="true">
                  <CalendarDays size={18} />
                </span>
                <div>
                  <h3>Daily Spire</h3>
                  <p>Streaks, the last 14 UTC days, and your recent daily climbs. Every player gets the same seed each UTC day.</p>
                </div>
              </div>
              <p className="fg-record-note" data-daily-goal>
                Today's Daily goal: <strong>{getDailyGoal(todayKey).label}</strong> —{' '}
                {isDailyGoalMet(dailyResults[todayKey], todayKey) ? 'met' : 'not met yet'}.
              </p>
              <div className="fg-daily-summary" aria-label="Daily Spire streak summary">
                <div>
                  <Flame size={14} aria-hidden="true" />
                  <span>Current streak</span>
                  <strong>
                    {dailyStreak.current} {dayWord(dailyStreak.current)}
                  </strong>
                </div>
                <div>
                  <Star size={14} aria-hidden="true" />
                  <span>Best streak</span>
                  <strong>
                    {dailyStreak.best} {dayWord(dailyStreak.best)}
                  </strong>
                </div>
                <div>
                  <Check size={14} aria-hidden="true" />
                  <span>Days played</span>
                  <strong>{dailyStreak.played}</strong>
                </div>
                <div>
                  <Trophy size={14} aria-hidden="true" />
                  <span>Warden wins</span>
                  <strong>{dailyStreak.won}</strong>
                </div>
              </div>
              <div className="fg-calendar-wrap">
                <div className="fg-calendar-head">
                  <span className="label">Last 14 UTC days</span>
                  <span className="fg-calendar-legend" aria-hidden="true">
                    <i className="is-won" /> Won <i className="is-played" /> Played <i className="is-none" /> Not played
                  </span>
                </div>
                <ol className="fg-calendar" aria-label="Daily Spire calendar for the last 14 UTC days">
                  {dailyCalendar.map(({ date, result }) => {
                    const state = result ? (result.won ? 'won' : 'played') : 'none';
                    const starterName = result ? MONSTERS[result.starterId]?.name ?? result.starterId : '';
                    const outcome = result
                      ? result.won
                        ? result.floor > 13
                          ? `Warden down · Floor ${result.floor}`
                          : 'Won'
                        : `Floor ${result.floor}`
                      : '';
                    const label = result
                      ? `${date}: ${outcome} with ${starterName}, ${result.score.toLocaleString('en-US')} points`
                      : `${date}: not played`;
                    return (
                      <li
                        key={date}
                        className={`fg-cal-day is-${state} ${date === todayKey ? 'is-today' : ''}`}
                        title={label}
                        aria-label={label}
                      >
                        <span className="fg-cal-day__num" aria-hidden="true">
                          {Number(date.slice(8, 10))}
                        </span>
                        <strong className="fg-cal-day__mark" aria-hidden="true">
                          {result ? (result.won ? 'W' : result.floor) : '·'}
                        </strong>
                      </li>
                    );
                  })}
                </ol>
              </div>
              {dailyRows.length > 0 ? (
                <ul className="fg-daily">
                  {dailyRows.map((entry) => (
                    <li key={entry.date}>
                      <span className="fg-daily__date">{entry.date}</span>
                      <span className="fg-daily__starter">{MONSTERS[entry.starterId]?.name ?? entry.starterId}</span>
                      <span className={`fg-daily__outcome ${entry.won ? 'is-won' : ''}`}>
                        {entry.won ? (entry.floor > 13 ? `Warden down · Floor ${entry.floor}` : 'Won') : `Floor ${entry.floor}`}
                      </span>
                      <strong className="fg-daily__score">{entry.score.toLocaleString()}</strong>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="fg-empty">No Daily Spire runs yet. Use the Daily seed on the title screen to join today’s climb.</p>
              )}
            </section>
          </div>
        ) : tab === 'milestones' ? (
          <div className="fg-milestones" id="fg-panel-milestones" role="tabpanel" aria-labelledby="fg-tab-milestones">
            <section className="fg-milestone-profile paper" aria-label="Profile title">
              <div className="fg-milestone-profile__body">
                <span className="label">Profile title</span>
                <strong>{equippedTitle ? equippedTitle.title : 'No title selected'}</strong>
                <p>
                  {equippedTitle
                    ? `From the milestone “${equippedTitle.name}”. Titles show on the title screen and are cosmetic only.`
                    : 'Unlocked milestones grant titles you can show on the title screen. Titles never change gameplay.'}
                </p>
              </div>
              {equippedTitle && onSetTitle ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm fg-milestone-clear"
                  onClick={() => {
                    sfx.play('click');
                    onSetTitle(null);
                  }}
                >
                  Clear title
                </button>
              ) : null}
            </section>
            <p className="fg-milestone-note">
              Milestones are saved on this device. Assisted runs, Daily archive replays and practice runs do not count
              toward scored milestones. Titles are cosmetic and give no gameplay power.
            </p>
            <div className="fg-milestone-grid">
              {MILESTONES.map((def) => {
                const unlockedAt = meta.milestones?.[def.id];
                const unlocked = unlockedAt !== undefined;
                const progress = getMilestoneProgress(meta, def.id);
                const pct = progress.target > 0 ? Math.round((Math.min(progress.current, progress.target) / progress.target) * 100) : 0;
                const Icon = MILESTONE_ICONS[def.icon];
                const equipped = meta.equippedMilestone === def.id && unlocked;
                return (
                  <article
                    key={def.id}
                    className={`fg-milestone paper ${unlocked ? 'is-unlocked' : 'is-locked'}`}
                    data-milestone-id={def.id}
                    data-unlocked={unlocked ? 'true' : 'false'}
                  >
                    <div className="fg-milestone__head">
                      <span className="fg-milestone__icon" aria-hidden="true">
                        <Icon size={19} />
                      </span>
                      <div className="fg-milestone__who">
                        <span className="fg-milestone__name">{def.name}</span>
                        <strong className="fg-milestone__title">{def.title}</strong>
                      </div>
                      <span className={`fg-milestone__badge ${unlocked ? 'is-unlocked' : ''}`}>
                        {unlocked ? <Check size={11} aria-hidden="true" /> : <Lock size={10} aria-hidden="true" />}
                        {unlocked ? 'Unlocked' : 'Locked'}
                      </span>
                    </div>
                    <p className="fg-milestone__desc">{def.description}</p>
                    <div
                      className="fg-milestone__bar"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={progress.target}
                      aria-valuenow={progress.current}
                      aria-label={`${def.name} progress`}
                    >
                      <span style={{ width: `${pct}%` }} />
                    </div>
                    <div className="fg-milestone__meta">
                      <span>{progress.detail}</span>
                      {unlocked ? <small>Unlocked {formatFinishedDate(unlockedAt)}</small> : null}
                    </div>
                    <div className="fg-milestone__actions">
                      {unlocked ? (
                        equipped ? (
                          <>
                            <button
                              type="button"
                              className="fg-milestone-title-btn is-active"
                              disabled
                              aria-label={`Title in use: ${def.title}`}
                            >
                              In use
                            </button>
                            {onSetTitle ? (
                              <button
                                type="button"
                                className="fg-milestone-title-btn"
                                aria-label={`Clear title: ${def.title}`}
                                onClick={() => {
                                  sfx.play('click');
                                  onSetTitle(null);
                                }}
                              >
                                Clear title
                              </button>
                            ) : null}
                          </>
                        ) : (
                          <button
                            type="button"
                            className="fg-milestone-title-btn"
                            disabled={!onSetTitle}
                            aria-label={`Show title: ${def.title}`}
                            onClick={() => {
                              if (!onSetTitle) return;
                              sfx.play('click');
                              onSetTitle(def.id);
                            }}
                          >
                            Show title
                          </button>
                        )
                      ) : (
                        <span className="fg-milestone__locked-note">
                          <Lock size={11} aria-hidden="true" /> Unlocks a profile title
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ) : tab === 'cards' ? (
          <div className="fg-codex" id="fg-panel-cards" role="tabpanel" aria-labelledby="fg-tab-cards">
            <div className="fg-codex__list">
              <div className="fg-codex__filters">
                <label className="fg-search">
                  <Search size={14} aria-hidden="true" />
                  <span className="sr-only">Search cards</span>
                  <input
                    type="search"
                    value={cardQuery}
                    onChange={(event) => setCardQuery(event.target.value)}
                    placeholder="Search cards"
                  />
                </label>
                <div className="fg-filter-row" role="group" aria-label="Filter cards by state">
                  {CODEX_FILTERS.map((filter) => {
                    const count = filter.id === 'all' ? CARD_IDS.length : cardStateCounts[filter.id];
                    return (
                      <button
                        key={filter.id}
                        type="button"
                        className={`fg-chip ${cardFilter === filter.id ? 'is-active' : ''}`}
                        aria-pressed={cardFilter === filter.id}
                        onClick={() => {
                          sfx.play('click');
                          setCardFilter(filter.id);
                        }}
                      >
                        {filter.label} <span>{count}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="fg-filter-row fg-filter-row--elements" role="group" aria-label="Filter cards by element">
                  {ELEMENT_FILTERS.map((filter) => (
                    <button
                      key={filter.id}
                      type="button"
                      className={`fg-chip fg-chip--el ${cardElement === filter.id ? 'is-active' : ''}`}
                      aria-pressed={cardElement === filter.id}
                      onClick={() => {
                        sfx.play('click');
                        setCardElement(filter.id);
                      }}
                    >
                      {filter.id !== 'all' ? <ElementIcon element={filter.id} /> : null}
                      {filter.label}
                    </button>
                  ))}
                </div>
              </div>
              {filteredCardIds.length === 0 ? (
                <p className="fg-empty">No cards match this filter.</p>
              ) : (
                <div className="fg-codex__items">
                  {filteredCardIds.map((id) => {
                    const def = CARDS[id];
                    const state = codexState(ownedCards, seenCardSet, id);
                    const selected = selectedCardDef?.id === id;
                    const info = ELEMENT_INFO[def.element];
                    return (
                      <button
                        key={id}
                        type="button"
                        data-card-id={id}
                        data-state={state}
                        className={`fg-codex-row ${selected ? 'is-selected' : ''} is-${state}`}
                        aria-pressed={selected}
                        aria-label={`${state === 'unknown' ? 'Unknown card' : `${def.name}, ${CARD_TYPE_LABEL[def.type]}, cost ${def.cost}`}, ${CODEX_STATE_LABEL[state]}`}
                        onClick={() => pickCard(id)}
                      >
                        <span className="fg-codex-row__cost" aria-hidden="true">
                          {state === 'unknown' ? '?' : def.cost}
                        </span>
                        <span className="fg-codex-row__el" style={{ color: info.color }} aria-hidden="true">
                          {state === 'unknown' ? <Lock size={13} /> : <ElementIcon element={def.element} />}
                        </span>
                        <span className="fg-codex-row__text">
                          <strong>{state === 'unknown' ? '???' : def.name}</strong>
                          <small>
                            {state === 'unknown'
                              ? 'Unknown card'
                              : `${CARD_TYPE_LABEL[def.type]} · ${CARD_RARITY_LABEL[def.rarity]}`}
                          </small>
                        </span>
                        <span className={`fg-codex-badge is-${state}`}>{CODEX_STATE_LABEL[state]}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <aside ref={detailRef} className="fg-detail fg-codex__detail paper" aria-live="polite" aria-label="Card entry">
              {selectedCardDef && selectedCardState !== 'unknown' ? (
                <>
                  <div className="fg-codex-detail__head">
                    <span className="label">
                      {CARD_TYPE_LABEL[selectedCardDef.type]} · {CARD_RARITY_LABEL[selectedCardDef.rarity]}
                    </span>
                    <h3>{selectedCardDef.name}</h3>
                    <div className="fg-detail__chips">
                      <span className="fg-el" style={{ background: selectedCardInfo.soft, borderColor: selectedCardInfo.color }}>
                        <ElementIcon element={selectedCardDef.element} /> {selectedCardInfo.label}
                      </span>
                      <span className={`fg-codex-badge is-${selectedCardState}`}>{CODEX_STATE_LABEL[selectedCardState]}</span>
                    </div>
                  </div>
                  <div className="fg-codex-detail__cards">
                    <div className="fg-codex-detail__card">
                      <span className="label">Base</span>
                      <CardView cardId={selectedCardDef.id} />
                    </div>
                    <div className="fg-codex-detail__card">
                      <span className="label">Upgrade preview</span>
                      <CardView cardId={selectedCardDef.id} upgraded />
                    </div>
                  </div>
                  <dl className="fg-codex-facts">
                    <div>
                      <dt>Base</dt>
                      <dd>
                        <strong>{selectedCardStats?.cost} Energy</strong> —{' '}
                        <KeywordText text={selectedCardStats?.text ?? ''} />
                      </dd>
                    </div>
                    <div>
                      <dt>Upgraded</dt>
                      <dd>
                        {selectedCardHasUpgrade ? (
                          <>
                            <strong>{selectedCardUpgradedStats?.cost} Energy</strong> —{' '}
                            <KeywordText text={selectedCardUpgradedStats?.text ?? ''} />
                          </>
                        ) : (
                          'No upgrade changes this card.'
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>In your decks</dt>
                      <dd>
                        {selectedCardCopies > 0
                          ? `${selectedCardCopies} ${selectedCardCopies === 1 ? 'copy' : 'copies'} in saved climbs`
                          : 'Not in a saved climb deck'}
                      </dd>
                    </div>
                    {selectedCardDef.flavor ? (
                      <div>
                        <dt>Flavor</dt>
                        <dd className="fg-codex-facts__flavor">{selectedCardDef.flavor}</dd>
                      </div>
                    ) : null}
                  </dl>
                </>
              ) : (
                <div className="fg-codex-detail__unknown">
                  <span className="fg-codex-detail__lock" aria-hidden="true">
                    <Lock size={22} />
                  </span>
                  <span className="label">Card entry</span>
                  <h3>Unknown card</h3>
                  <p>See this card in a battle, reward, shop or starter deck to reveal its full text and upgrade preview.</p>
                </div>
              )}
            </aside>
          </div>
        ) : (
          <div className="fg-codex" id="fg-panel-relics" role="tabpanel" aria-labelledby="fg-tab-relics">
            <div className="fg-codex__list">
              <div className="fg-codex__filters">
                <label className="fg-search">
                  <Search size={14} aria-hidden="true" />
                  <span className="sr-only">Search held items</span>
                  <input
                    type="search"
                    value={relicQuery}
                    onChange={(event) => setRelicQuery(event.target.value)}
                    placeholder="Search held items"
                  />
                </label>
                <div className="fg-filter-row" role="group" aria-label="Filter held items by state">
                  {CODEX_FILTERS.map((filter) => {
                    const count = filter.id === 'all' ? RELIC_IDS.length : relicStateCounts[filter.id];
                    return (
                      <button
                        key={filter.id}
                        type="button"
                        className={`fg-chip ${relicFilter === filter.id ? 'is-active' : ''}`}
                        aria-pressed={relicFilter === filter.id}
                        onClick={() => {
                          sfx.play('click');
                          setRelicFilter(filter.id);
                        }}
                      >
                        {filter.label} <span>{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {filteredRelicIds.length === 0 ? (
                <p className="fg-empty">No held items match this filter.</p>
              ) : (
                <div className="fg-codex__items">
                  {filteredRelicIds.map((id) => {
                    const def = RELICS[id];
                    const state = codexState(ownedRelics, seenRelicSet, id);
                    const selected = selectedRelicDef?.id === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        data-relic-id={id}
                        data-state={state}
                        className={`fg-codex-row ${selected ? 'is-selected' : ''} is-${state}`}
                        aria-pressed={selected}
                        aria-label={`${state === 'unknown' ? 'Unknown held item' : `${def.name}, ${RELIC_RARITY_LABEL[def.rarity]} held item`}, ${CODEX_STATE_LABEL[state]}`}
                        onClick={() => pickRelic(id)}
                      >
                        <span className="fg-codex-row__icon" aria-hidden="true">
                          {state === 'unknown' ? <Lock size={14} /> : <Sparkles size={14} />}
                        </span>
                        <span className="fg-codex-row__text">
                          <strong>{state === 'unknown' ? '???' : def.name}</strong>
                          <small>
                            {state === 'unknown'
                              ? 'Unknown held item'
                              : `${RELIC_RARITY_LABEL[def.rarity]} · ${
                                  FORGED_RELIC_IDS.includes(def.id) ? 'Forged at a shop' : `${def.price} gold`
                                }`}
                          </small>
                        </span>
                        <span className={`fg-codex-badge is-${state}`}>{CODEX_STATE_LABEL[state]}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <aside ref={detailRef} className="fg-detail fg-codex__detail paper" aria-live="polite" aria-label="Held item entry">
              {selectedRelicDef && selectedRelicState !== 'unknown' ? (
                <>
                  <div className="fg-codex-detail__head">
                    <span className="label">{RELIC_RARITY_LABEL[selectedRelicDef.rarity]} held item</span>
                    <h3>{selectedRelicDef.name}</h3>
                    <div className="fg-detail__chips">
                      <span className={`fg-codex-badge is-${selectedRelicState}`}>{CODEX_STATE_LABEL[selectedRelicState]}</span>
                      <span className="fg-codex-detail__cost">
                        {FORGED_RELIC_IDS.includes(selectedRelicDef.id)
                          ? 'Forged at a shop'
                          : `${selectedRelicDef.price} gold`}
                      </span>
                    </div>
                  </div>
                  <p className="fg-detail__flavor">{selectedRelicDef.description}</p>
                  <p className="fg-codex-detail__flavor">{selectedRelicDef.flavor}</p>
                  <dl className="fg-codex-facts">
                    <div>
                      <dt>Effect</dt>
                      <dd>{selectedRelicDef.description}</dd>
                    </div>
                    <div>
                      <dt>Rarity</dt>
                      <dd>{RELIC_RARITY_LABEL[selectedRelicDef.rarity]}</dd>
                    </div>
                    <div>
                      <dt>In your bags</dt>
                      <dd>
                        {selectedRelicCopies === 0
                          ? 'Not carried in a saved climb'
                          : selectedRelicCopies === 1
                            ? 'Carried in 1 saved climb'
                            : `Carried in ${selectedRelicCopies} saved climbs`}
                      </dd>
                    </div>
                  </dl>
                </>
              ) : (
                <div className="fg-codex-detail__unknown">
                  <span className="fg-codex-detail__lock" aria-hidden="true">
                    <Lock size={22} />
                  </span>
                  <span className="label">Held item entry</span>
                  <h3>Unknown held item</h3>
                  <p>
                    {FORGED_RELIC_IDS.includes(selectedRelicDef.id)
                      ? 'Forge this item from its two base held items at a shop to reveal its effect and flavor.'
                      : 'See this held item in a reward, shop, event or climb bag to reveal its effect and flavor.'}
                  </p>
                </div>
              )}
            </aside>
          </div>
        )}
      </div>
    </Modal>
    {recapEntry ? <RunRecapModal entry={recapEntry} onClose={() => setRecapEntryId(null)} /> : null}
    </>
  );
}

export default FieldGuideModal;
