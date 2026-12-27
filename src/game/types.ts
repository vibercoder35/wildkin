/* ------------------------------------------------------------------ *
 *  WILDKIN — shared data schemas
 *  Every module (data, engine, art, UI) imports its types from here.
 * ------------------------------------------------------------------ */

export type Element = 'fire' | 'water' | 'grass' | 'electric';
export type Effectiveness = 'super' | 'neutral' | 'resisted';

export type CardType = 'attack' | 'skill' | 'power' | 'capture';
export type Rarity = 'starter' | 'common' | 'uncommon' | 'rare' | 'special';

/** Visual motif keys understood by CardArt. */
export type CardArtKey =
  | 'slash'
  | 'guard'
  | 'howl'
  | 'orb'
  | 'switch'
  | 'flame'
  | 'wave'
  | 'leaf'
  | 'spark'
  | 'storm'
  | 'bloom'
  | 'fang'
  | 'shell'
  | 'mend'
  | 'seed'
  | 'cinder'
  | 'tide'
  | 'bolt'
  | 'root'
  | 'dash'
  | 'roar'
  | 'prism';

/* ----------------------------- Cards ------------------------------ */

export interface StatusApplication {
  burn?: number;
  weak?: number;
  vulnerable?: number;
}

export interface SelfStatusApplication extends StatusApplication {
  strength?: number;
}

export interface CardEffects {
  /** Base damage per hit, before strength / type / status modifiers. */
  damage?: number;
  /** Number of hits. Defaults to 1. */
  hits?: number;
  /** Flat bonus damage per hit while the enemy has the given status. */
  bonusVsStatus?: { status: 'burn' | 'weak' | 'vulnerable'; amount: number };
  /** Block gained by the active monster. */
  block?: number;
  /** Cards drawn. */
  draw?: number;
  /** Energy gained immediately. */
  energy?: number;
  /** HP healed on the active monster. */
  heal?: number;
  /** HP lost by the active monster (ignores Block, cannot drop below 1). */
  loseHp?: number;
  /** Statuses applied to the enemy. */
  applyEnemy?: StatusApplication;
  /** Statuses applied to the active monster. */
  applySelf?: SelfStatusApplication;
  /** Free switch to the next living party member (does not cost 1 Energy). */
  switchNext?: boolean;
  /** Attempt to capture a wild enemy below 30% HP. */
  capture?: boolean;
}

export interface CardDef {
  id: string;
  name: string;
  /** Species that owns this signature card. Omitted for neutral cards. */
  monsterId?: string;
  element: Element | 'none';
  type: CardType;
  rarity: Rarity;
  cost: number;
  /** New cost after upgrade, if it changes. */
  upgradedCost?: number;
  effects: CardEffects;
  /** Full replacement effects after upgrade (omit when the upgrade only changes cost/text). */
  upgradedEffects?: CardEffects;
  /** Rules text at base level. Must match `effects`. */
  text: string;
  /** Rules text after upgrade. Must match `upgradedEffects` / cost. */
  upgradedText?: string;
  art: CardArtKey;
  flavor?: string;
  /** Card is removed from the deck for the rest of this battle after being played. */
  exhaust?: boolean;
}

export interface CardInstance {
  uid: string;
  cardId: string;
  upgraded: boolean;
}

/* --------------------------- Monsters ----------------------------- */

export interface EnemyMove {
  id: string;
  name: string;
  /** Attack element. Defaults to the monster's element. */
  element?: Element;
  /** Base damage per hit before floor scaling. */
  damage?: number;
  /** Number of hits. Defaults to 1. */
  hits?: number;
  /** Block gained by the enemy. */
  block?: number;
  /** HP healed by the enemy. */
  heal?: number;
  /** Strength gained by the enemy (permanent for the battle). */
  strength?: number;
  /** Statuses inflicted on the player's active monster. */
  applyPlayer?: StatusApplication;
  /** Optional flavor sentence shown in the move tooltip. */
  description?: string;
}

export type MonsterRole = 'starter' | 'wild' | 'elite' | 'boss';

export interface MonsterDef {
  id: string;
  name: string;
  /** Short epithet, e.g. "The Hearthfox". */
  title: string;
  element: Element;
  role: MonsterRole;
  /** False for trainer-only elites and the boss. */
  recruitable: boolean;
  flavor: string;
  /** Max HP when this monster is in the player's party. */
  maxHp: number;
  /** Base HP when this monster appears as an enemy (scaled by floor in combat). */
  enemyHp: number;
  /** Starter decks only: full list of cards the player begins with. */
  starterDeck?: { cardId: string; copies: number }[];
  /** Four unique signature card ids (empty for non-recruitable elites / boss). */
  signatureCards: string[];
  moves: EnemyMove[];
  /** Cyclic sequence of move ids. Length 3–5. */
  movePattern: string[];
  /** Wild encounter pool window (node row, inclusive). */
  minFloor?: number;
  maxFloor?: number;
  /** Boss / elite artwork is displayed larger. */
  heavy?: boolean;
}

/* ---------------------------- Relics ------------------------------ */

export type RelicEffect =
  | { type: 'turn1Energy'; amount: number }
  | { type: 'postBattleHeal'; amount: number }
  | { type: 'elementDamage'; element: Element; amount: number }
  | { type: 'startBlock'; amount: number }
  | { type: 'firstAttackBonus'; amount: number }
  | { type: 'burnBonus'; amount: number }
  | { type: 'blockOnSwitch'; amount: number }
  | { type: 'turn1Draw'; amount: number }
  | { type: 'goldBonusPercent'; amount: number }
  | { type: 'shopDiscountPercent'; amount: number }
  | { type: 'restHealBonusPercent'; amount: number }
  | { type: 'maxHp'; amount: number };

export type RelicRarity = 'common' | 'uncommon' | 'rare';

export interface RelicDef {
  id: string;
  name: string;
  description: string;
  flavor: string;
  rarity: RelicRarity;
  price: number;
  effect: RelicEffect;
}

/* ---------------------------- Events ------------------------------ */

/** Upgrade up to `count` un-upgraded matching cards in the deck. */
export interface CardUpgradeEffect {
  /** Number of cards to upgrade. Defaults to 1. */
  count?: number;
  /** Match one exact card id. */
  cardId?: string;
  /** Match cards of this element. */
  element?: Element;
  /** Match signature cards that belong to this species. */
  speciesId?: string;
  /** Gold granted instead when no matching card can be upgraded. */
  fallbackGold?: number;
}

export interface MysteryEffect {
  /** Gold change (negative values are clamped at 0 gold). */
  gold?: number;
  /** Heal every party member by this % of max HP (revives fainted members). */
  healPartyPercent?: number;
  /** Heal every party member by this flat amount (revives fainted members). */
  healPartyFlat?: number;
  /** Active monster loses this % of max HP (ignores Block, stops at 1 HP). */
  hurtActivePercent?: number;
  /** Every party member gains this much max HP and current HP. */
  maxHpGain?: number;
  /** Upgrade N random un-upgraded cards in the deck. */
  upgradeRandomCards?: number;
  /** Upgrade matching cards in the deck, with optional fallback gold. */
  upgradeCards?: CardUpgradeEffect;
  /** Add a random card of this rarity from the reward pool. */
  addRandomCard?: 'common' | 'uncommon' | 'rare';
  /** Grant this relic if the player does not already own it. */
  grantRelicId?: string;
  /** Fully heal every party member (revives fainted members). */
  fullHealParty?: boolean;
}

export interface MysteryOption {
  id: string;
  label: string;
  hint?: string;
  /** Option is disabled when the player has less gold than this. */
  requiresGold?: number;
  /** Extra conditions. An option whose extra condition is not met is hidden. */
  requiresSpecies?: string;
  requiresElement?: Element;
  requiresRelicId?: string;
  requiresChoice?: { eventId: string; optionId: string };
  minFloor?: number;
  maxFloor?: number;
  effects: MysteryEffect;
  resultText: string;
}

export interface MysteryEventDef {
  id: string;
  title: string;
  description: string;
  options: MysteryOption[];
  /** Signature encounter for this species. It appears only when you own the species. */
  speciesId?: string;
  /** Floor window (1–13) for a signature encounter. */
  minFloor?: number;
  maxFloor?: number;
}

/* --------------------------- Run / Map ---------------------------- */

export type NodeType = 'wild' | 'elite' | 'rest' | 'shop' | 'event' | 'boss';
export type RunPhase =
  | 'map'
  | 'battle'
  | 'reward'
  | 'rest'
  | 'shop'
  | 'event'
  | 'won'
  | 'lost';

export interface MapNode {
  id: string;
  row: number;
  col: number;
  type: NodeType;
  next: string[];
  prev: string[];
}

export interface GameMap {
  rows: MapNode[][];
  nodes: Record<string, MapNode>;
  bossId: string;
}

export interface MonsterInstance {
  uid: string;
  speciesId: string;
  hp: number;
  maxHp: number;
}

/* --------------------------- Combat ------------------------------- */

export type BattleKind = 'wild' | 'elite' | 'boss';
export type BattlePhase = 'player' | 'enemy' | 'won' | 'lost';
export type StatusName = 'burn' | 'weak' | 'vulnerable' | 'strength';

export interface CombatantStatus {
  block: number;
  burn: number;
  weak: number;
  vulnerable: number;
  strength: number;
}

export interface BattleEnemy extends CombatantStatus {
  speciesId: string;
  kind: BattleKind;
  trainerName?: string;
  hp: number;
  maxHp: number;
  patternIndex: number;
  enraged: boolean;
  floorRow: number;
}

export interface BattleState {
  kind: BattleKind;
  nodeId: string;
  floorRow: number;
  activeUid: string;
  /** Combat-only statuses per party member uid. */
  partyStatus: Record<string, CombatantStatus>;
  energy: number;
  maxEnergy: number;
  turn: number;
  drawPile: CardInstance[];
  hand: CardInstance[];
  discardPile: CardInstance[];
  exhaustPile: CardInstance[];
  enemy: BattleEnemy;
  phase: BattlePhase;
  cardsPlayed: number;
  attacksPlayed: number;
  captured: boolean;
}

/** UI-facing events emitted by combat actions (for FX, sound, and the combat log). */
export type CombatEvent =
  | {
      type: 'damage';
      target: 'enemy' | 'player';
      amount: number;
      blocked: number;
      effectiveness: Effectiveness;
      source: 'attack' | 'burn' | 'self';
      label?: string;
    }
  | { type: 'block'; target: 'enemy' | 'player'; amount: number }
  | { type: 'heal'; target: 'enemy' | 'player'; amount: number }
  | { type: 'status'; target: 'enemy' | 'player'; status: StatusName; amount: number }
  | { type: 'draw'; count: number }
  | { type: 'discard'; count: number }
  | { type: 'energy'; amount: number }
  | { type: 'switch'; toUid: string; toName: string; automatic: boolean }
  | { type: 'faint'; name: string }
  | { type: 'capture'; success: boolean; name: string; speciesId: string }
  | { type: 'enemyMove'; moveName: string; monsterName: string }
  | { type: 'enrage'; name: string }
  | { type: 'relic'; relicId: string; text: string }
  | { type: 'exhaust'; cardName: string }
  | { type: 'victory'; reason: 'defeat' | 'capture' }
  | { type: 'defeat' };

export interface EnemyIntentPreview {
  moveId: string;
  moveName: string;
  /** One-line intent label, e.g. "Attack 9 × 2 + Inflict 1 Weak". */
  text: string;
  element: Element;
  damagePerHit?: number;
  totalDamage?: number;
  hits?: number;
  block?: number;
  heal?: number;
  strength?: number;
  effectiveness?: Effectiveness;
  description?: string;
  isAttack: boolean;
}

/* ------------------------ Rewards / Shop -------------------------- */

export interface RewardState {
  nodeId: string;
  nodeType: NodeType;
  gold: number;
  cardChoices: string[];
  relicId?: string;
  /** HP restored to each conscious party member by Dewdrop Moss after the battle. */
  healed?: number;
  /** Monster recruited through Capture this battle, if any. */
  caught?: {
    speciesId: string;
    name: string;
    joinedParty: boolean;
  };
  cardChoiceMade: boolean;
  chosenCardId: string | null;
}

export interface ShopStock {
  nodeId: string;
  relicIds: string[];
  cardIds: string[];
  soldRelics: string[];
  soldCards: string[];
  removeCost: number;
  removeUsed: boolean;
}

/* --------------------------- Run state ---------------------------- */

export interface EventVisit {
  eventId: string;
  resolved: boolean;
  chosenOptionId?: string;
  resultText?: string;
}

export interface RunState {
  version: number;
  id: string;
  seed: number;
  /** Warden's Oath rank for this run (0 = standard climb, 1–5 = harder ranks). */
  oath: number;
  /** True when this run uses the shared Daily Spire seed. */
  isDaily: boolean;
  /** UTC date key (YYYY-MM-DD) for a Daily Spire run. */
  dailyDate?: string;
  /** Extra Summit climbs started after beating the Warden (0 = base Spire). */
  summitLeg: number;
  /** Chosen option per event id, so later events can react to earlier choices. */
  eventChoices: Record<string, string>;
  /** Catches already recorded in meta before the current Summit leg. */
  summitBankedCaught?: number;
  /** Deterministic random state (uint32), advanced by run and battle actions. */
  rngState: number;
  /** Species encountered during this run (wild, elite, and boss). */
  seenSpecies: string[];
  /** Species caught during this run. */
  caughtSpecies: string[];
  starterId: string;
  party: MonsterInstance[];
  reserve: MonsterInstance[];
  deck: CardInstance[];
  relics: string[];
  gold: number;
  map: GameMap;
  /** Completed node ids, in order. Forms the path from floor 1 to the current floor. */
  path: string[];
  /** Node currently being visited (null while on the map). */
  currentNodeId: string | null;
  phase: RunPhase;
  battle: BattleState | null;
  reward: RewardState | null;
  shop: ShopStock | null;
  eventVisit: EventVisit | null;
  shops: Record<string, ShopStock>;
  seenEventIds: string[];
  totalCaught: number;
  battlesWon: number;
  goldEarned: number;
  startedAt: number;
  endedAt?: number;
  resultRecorded: boolean;
  score?: number;
  defeatReason?: string;
  /** Newly unlocked starter ids from this run (for the result screen). */
  unlocks?: string[];
  /** New Warden's Oath rank unlocked by winning this run. */
  newOath?: number;
  /** Monotonic counter for card / monster instance uids. */
  nextUid: number;
}

/* ------------------------ Meta progression ------------------------ */

export interface StarterRecord {
  runs: number;
  wins: number;
  bestScore: number;
  bestFloor: number;
}

export interface DailyResult {
  /** UTC date key (YYYY-MM-DD). */
  date: string;
  starterId: string;
  score: number;
  floor: number;
  won: boolean;
}

/** Best records for one Oath rank (same shape as a starter record). */
export type OathRecord = StarterRecord;

/** Best result for each seed code. */
export interface SeedRecord {
  seed: number;
  starterId: string;
  oath: number;
  score: number;
  floor: number;
  /** True when the Warden was defeated in this run (including Summit runs). */
  won: boolean;
  /** Timestamp (epoch ms) of the latest result for this seed. */
  at: number;
}

/** One finished run in the local climb log. */
export interface RunLogEntry {
  /** Run id. A Summit continuation updates the entry from the base run. */
  id: string;
  /** Timestamp (epoch ms) of the latest finish. */
  finishedAt: number;
  starterId: string;
  seed: number;
  oath: number;
  isDaily: boolean;
  dailyDate?: string;
  /** True when the last climb leg ended in victory. */
  won: boolean;
  /** Total floors reached (13 = base Warden; higher in the Summit). */
  floor: number;
  score: number;
  caught: number;
  relics: string[];
  party: string[];
  /** 0 = base Spire; 1+ = this run ended during that Summit leg. */
  summitLeg: number;
}

export interface MetaState {
  unlockedStarters: string[];
  bestScore: number;
  runsPlayed: number;
  runsWon: number;
  highestFloor: number;
  totalCaught: number;
  lastStarterId: string;
  muted: boolean;
  /** Species seen in battle at least once (for the Field Guide). */
  seenSpecies: string[];
  /** Species caught at least once (for the Field Guide). */
  caughtSpecies: string[];
  /** Per-starter records (for the Field Guide). */
  starterRecords: Record<string, StarterRecord>;
  /** Highest Warden's Oath rank unlocked (0–5). */
  oathUnlocked: number;
  /** Daily Spire results keyed by UTC date (YYYY-MM-DD). */
  dailyResults: Record<string, DailyResult>;
  /** Best results for each Oath rank, keyed by rank "0".."5". */
  oathRecords: Record<string, OathRecord>;
  /** Best result for each seed, keyed by String(seed). Capped to 100 seeds. */
  seedRecords: Record<string, SeedRecord>;
  /** Recent finished runs, newest first. Capped to 30 entries. */
  runHistory: RunLogEntry[];
  /** Deepest total floor reached after entering the Summit (0 if never entered). */
  bestSummitFloor: number;
}

/** New run options. Omitted fields use random seed, no Oath and no daily flag. */
export interface StartRunOptions {
  seed?: number | null;
  oath?: number;
  isDaily?: boolean;
  dailyDate?: string;
}

/** Data version written inside saves and exports. Storage key names stay v1 for compatibility. */
export const SAVE_VERSION = 3;
/** Highest Warden's Oath rank. */
export const MAX_OATH = 5;
/** Safety cap for Summit legs in saves and battle scaling. */
export const MAX_SUMMIT_LEG = 99;
export const META_KEY = 'wildkin.meta.v1';
export const RUN_KEY = 'wildkin.run.v1';
export const STARTING_GOLD = 40;
export const BASE_ENERGY = 3;
export const HAND_SIZE = 5;
export const CAPTURE_THRESHOLD = 0.3;
export const ACT_ROWS = 12; // 12 node rows + 1 boss row = 13 floors
