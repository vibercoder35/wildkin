/* ------------------------------------------------------------------ *
 *  WILDKIN — shared data schemas
 *  Every module (data, engine, art, UI) imports its types from here.
 * ------------------------------------------------------------------ */

export type Element = 'fire' | 'water' | 'grass' | 'electric' | 'earth' | 'frost';
export type Effectiveness = 'super' | 'neutral' | 'resisted';
/** How well a card's element matches the active wildkin using it. */
export type TypeMatch = 'same' | 'off' | 'neutral';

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
  /** Extra effect when the target enemy has the given status before this card resolves. */
  triggerVsStatus?: {
    status: 'burn' | 'weak' | 'vulnerable';
    energy?: number;
    draw?: number;
    block?: number;
  };
  /** Extra effect when the active wildkin switched during this turn (includes this card's own switch). */
  switchBonus?: { damage?: number; block?: number; draw?: number; energy?: number };
  /** After the card's direct damage, deal damagePerStack per stack of the status on the target, then remove all stacks. */
  detonateStatus?: { status: 'burn' | 'weak' | 'vulnerable'; damagePerStack: number };
  /** Double the stacks of the given status on the target enemy. */
  doubleStatus?: 'burn' | 'weak' | 'vulnerable';
  /** Damage and enemy statuses apply to every living enemy instead of only the selected target. */
  allEnemies?: boolean;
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

export type UpgradePathId = 'a' | 'b';

export interface CardInstance {
  uid: string;
  cardId: string;
  upgraded: boolean;
  /** Branching upgrade path chosen when upgraded. Omitted means the classic path ('a'). */
  upgradePath?: UpgradePathId;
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
  | { type: 'maxHp'; amount: number }
  | { type: 'firstCardDiscount'; amount: number }
  | { type: 'firstSkillDiscount'; amount: number }
  | { type: 'captureDiscount'; amount: number }
  | { type: 'switchDraw'; amount: number }
  | { type: 'switchHeal'; amount: number }
  | { type: 'enemyBurnBonus'; amount: number }
  | { type: 'statusDamageBonus'; amount: number }
  | { type: 'startStrength'; amount: number }
  | { type: 'extraCardChoice'; amount: number };

export type RelicRarity = 'common' | 'uncommon' | 'rare';

export interface RelicDef {
  id: string;
  name: string;
  description: string;
  flavor: string;
  rarity: RelicRarity;
  price: number;
  effect: RelicEffect;
  /** Extra passive effects for forged held items. */
  bonusEffects?: RelicEffect[];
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

export interface StoryInfo {
  chainId: string;
  chainTitle: string;
  step: number;
  totalSteps: number;
  /** Short hint for the active lead shown on the map and in the run menu. */
  leadHint?: string;
}

export interface StoryLead {
  chainId: string;
  chainTitle: string;
  nextStep: number;
  totalSteps: number;
  nextTitle: string;
  leadHint: string;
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
  /** Event-level condition for a linked story step: requires an earlier event choice. */
  requiresChoice?: { eventId: string; optionId: string };
  /** Multi-step story chain metadata. */
  story?: StoryInfo;
}

/* --------------------------- Run / Map ---------------------------- */

export type LandmarkKind = 'nest' | 'well' | 'shrine';
/** Seeded twist applied to one Summit leg. */
export type SummitModifierId =
  | 'ashen_sky'
  | 'gilded_trail'
  | 'predator_wind'
  | 'quiet_hearth'
  | 'open_sky'
  | 'moonlit_road';
/** Summit-only stop type. It never appears on base Spire maps. */
export type SummitStopType = 'cache';
export type NodeType = 'wild' | 'elite' | 'rest' | 'shop' | 'event' | 'boss' | 'gatekeeper' | SummitStopType | LandmarkKind;
export type RunPhase =
  | 'map'
  | 'battle'
  | 'victory'
  | 'reward'
  | 'rest'
  | 'shop'
  | 'event'
  | 'landmark'
  | 'summit_stop'
  | 'won'
  | 'lost';

/** State of a rare map landmark stop. */
export interface LandmarkVisit {
  nodeId: string;
  kind: LandmarkKind;
  resolved: boolean;
  chosenOptionId?: string;
  /** Card chosen for a Card Shrine duplication or transformation. */
  cardUid?: string;
  /** Species offered by a Wildkin Nest, picked when the stop opens. */
  wildkinOptions?: string[];
  /** Card id produced by transforming a card at a Card Shrine. */
  rewardCardId?: string;
  resultText?: string;
}

/** State of a Summit-only Warden's Cache stop. */
export interface SummitStopVisit {
  nodeId: string;
  resolved: boolean;
  chosenBoonId?: string;
  resultText?: string;
}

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
  /** Grove Warden species for this map's boss node. Omitted in older saves. */
  bossSpeciesId?: string;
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
export type BattleSpeed = 'normal' | 'fast' | 'instant';

/** Player comfort and audio settings. Saved in meta. */
export interface GameSettings {
  battleSpeed: BattleSpeed;
  largeText: boolean;
  reducedMotion: boolean;
  volume: number;
  /** Play the synthesized background score. */
  musicEnabled: boolean;
  /** Loudness of the background score, separate from sound effects. */
  musicVolume: number;
  /** Use stronger outlines and contrast across screens. */
  highContrast: boolean;
  /** Show short first-time tips when a new rule appears. */
  tipsEnabled: boolean;
}

export type StarterLoadoutId = 'classic' | 'alternate';

/** Optional help toggles for an unscored Assisted run. */
export interface AssistOptions {
  /** Party wildkin start with 25% more max HP and current HP. */
  extraHp: boolean;
  /** Enemy attacks deal 25% less damage. */
  softerEnemies: boolean;
}

export type BattleLogKind = 'card' | 'enemy' | 'damage' | 'block' | 'heal' | 'status' | 'switch' | 'system';

/** One line in the battle log. Entries with `detail` can expand to show the math. */
export interface BattleLogEntry {
  id: number;
  turn: number;
  kind: BattleLogKind;
  text: string;
  detail?: string;
}

/** Active Wildkin request progress for the current battle. */
export interface ActiveRequest {
  defId: string;
  speciesId: string;
  progress: number;
  target: number;
  /** Request goal reached on this battle's victory; reward is claimed with battle spoils. */
  ready?: boolean;
}

export interface RequestResultSummary {
  defId: string;
  speciesId: string;
  title: string;
  rewardText: string;
}

export interface RequestState {
  active: ActiveRequest | null;
  completed: string[];
  lastResult?: RequestResultSummary | null;
}

export interface BondLevelUp {
  speciesId: string;
  fromLevel: number;
  toLevel: number;
}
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
  /** Seed-based move-set variant (1 = alternate elite / Warden pattern). */
  variant?: number;
  /** Assisted runs: multiplier applied to this enemy's attack damage (0.75 = 25% less). */
  assistDamageMult?: number;
  /** Species id of a second habit this enemy also uses (Oath X Wardens). */
  extraTraitSpeciesId?: string;
}

/** Per-turn counters for player-side rule hooks. Reset at the start of each player turn. */
export interface PlayerTurnFlags {
  /** Cards that cost Energy played this turn. Free cards (cost 0) do not count. */
  cardsPlayed: number;
  /** Skill cards that cost Energy played this turn. Free Skills (cost 0) do not count. */
  skillsPlayed: number;
  /** True after the active wildkin switched during this turn. */
  switched: boolean;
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
  /** Enemies in this fight (1–3). Slot 0 is the first wildkin or the single elite/Warden. */
  enemies: BattleEnemy[];
  /** Index of the enemy targeted by single-target cards and Capture. */
  targetIndex: number;
  phase: BattlePhase;
  cardsPlayed: number;
  attacksPlayed: number;
  captured: boolean;
  /** Turn-by-turn battle log with expandable damage math. */
  log?: BattleLogEntry[];
  /** Per-turn bookkeeping for the enemy's special habit (elites and Wardens). */
  foeTurn?: FoeTurnState;
  /** Per-turn bookkeeping for player-side rule hooks (relic discounts, switch cards). */
  turnFlags?: PlayerTurnFlags;
  /** Perk trigger keys already used this turn (species signature perks). Optional for older saves. */
  perkTriggers?: string[];
  /** Name of the enemy (or hazard) that ended the battle in defeat. Optional for older saves. */
  defeatedBy?: string;
}

/** Per-turn counters for an enemy's special habit. Reset at the start of each player turn. */
export interface FoeTurnState {
  /** Cards the player has played this turn. */
  cardsPlayed: number;
  /** Habit ids that already triggered this turn (once-per-turn habits). */
  triggered: string[];
}

export type PactBurdenType =
  | 'enemyStartStrength'
  | 'restHealPenaltyPercent'
  | 'enemyHpPercent'
  | 'battleGoldPercent'
  | 'shopPricePercent'
  | 'firstTurnEnergyPenalty';

export interface PactBurden {
  type: PactBurdenType;
  amount: number;
}

export type PactReward =
  | { type: 'grantRelic'; rarities: RelicRarity[] }
  | { type: 'upgradeRandomCards'; count: number }
  | { type: 'gold'; amount: number }
  | { type: 'maxHpGain'; amount: number }
  | { type: 'addRandomCard'; rarity: 'common' | 'uncommon' | 'rare' };

export interface SpirePactDef {
  id: string;
  name: string;
  description: string;
  burdenLabel: string;
  rewardLabel: string;
  rewardText: string;
  burdens: PactBurden[];
  reward: PactReward;
}

/** UI-facing events emitted by combat actions (for FX, sound, and the combat log). */
export type CombatEvent =
  | {
      type: 'cardPlayed';
      cardId: string;
      cardName: string;
      cost: number;
      element: Element | 'none';
      cardType: CardType;
      monsterId?: string;
      upgraded: boolean;
    }
  | {
      type: 'damage';
      target: 'enemy' | 'player';
      amount: number;
      blocked: number;
      effectiveness: Effectiveness;
      source: 'attack' | 'burn' | 'self';
      label?: string;
    }
  | { type: 'block'; target: 'enemy' | 'player'; amount: number; perkName?: string }
  | { type: 'heal'; target: 'enemy' | 'player'; amount: number; perkName?: string }
  | { type: 'status'; target: 'enemy' | 'player'; status: StatusName; amount: number; perkName?: string }
  | { type: 'draw'; count: number; perkName?: string }
  | { type: 'discard'; count: number; perkName?: string }
  | { type: 'energy'; amount: number; perkName?: string }
  | { type: 'switch'; toUid: string; toName: string; automatic: boolean }
  | { type: 'faint'; name: string }
  | { type: 'capture'; success: boolean; name: string; speciesId: string }
  | { type: 'enemyMove'; moveName: string; monsterName: string }
  | { type: 'enrage'; name: string }
  | { type: 'relic'; relicId: string; text: string }
  | { type: 'exhaust'; cardName: string }
  | { type: 'victory'; reason: 'defeat' | 'capture' }
  | { type: 'defeat' }
  | { type: 'bond'; speciesId: string; amount: number; label?: string };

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

/** Exact reward delivered when a pact is accepted, so the result can name it. */
export interface PactRewardGain {
  /** Gold or max HP amount for flat rewards. */
  amount?: number;
  /** Relic granted by the pact. */
  relicId?: string;
  /** Deck card added by the pact. */
  cardUid?: string;
  /** Deck cards upgraded by the pact. */
  upgradedCardUids?: string[];
}

export interface PactOffer {
  ids: string[];
  resolved: boolean;
  acceptedId?: string;
  /** Exact reward from the accepted pact. Missing in older saves. */
  gain?: PactRewardGain;
}

export interface RewardState {
  nodeId: string;
  nodeType: NodeType;
  gold: number;
  cardChoices: string[];
  relicId?: string;
  /** Pick-one held item choices (Wardens and the floor-7 gatekeeper). Omitted when there is no item choice. */
  relicChoices?: string[];
  /** False while the player still has to pick or skip from relicChoices. Missing means no pending choice. */
  relicChoiceMade?: boolean;
  chosenRelicId?: string | null;
  /** Optional Spire Pacts offered after some battles. */
  pactOffer?: PactOffer;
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
  /** Wildkin request completed by winning this battle, if any. */
  requestResult?: RequestResultSummary;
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

/** Summary stats for the whole climb, shown in the Climb report on the result screen. */
export interface RunStats {
  /** Total damage dealt to enemies this climb, including damage absorbed by Block. */
  damageDealt: number;
  /** Cards played this climb. */
  cardsPlayed: number;
  /** Total damage dealt to enemies per card id, for the best-card stat. */
  cardDamage: Record<string, number>;
  /** Bond points earned for catchable species this climb. */
  bondEarned: number;
  /** HP lost from enemy attacks, Burn and self costs this climb. Optional for older saves. */
  damageTaken?: number;
  /** Largest single hit of damage taken by the party this climb. Optional for older saves. */
  biggestHitTaken?: { amount: number; source: string } | null;
}

export interface EventVisit {
  eventId: string;
  resolved: boolean;
  chosenOptionId?: string;
  resultText?: string;
}

/** Compact state of a short Warden Gauntlet run (three Warden fights in a row). */
export interface GauntletState {
  /** 1-based round currently being fought. */
  round: number;
  /** Total Warden rounds in this gauntlet (always 3 for now). */
  totalRounds: number;
  /** Seeded Warden species order, one per round. */
  order: string[];
  /** Timestamp (epoch ms) when the gauntlet started, for the best-time record. */
  startedAt: number;
  /** Active play time accumulated between actions; long idle/offline gaps are skipped. */
  elapsedMs?: number;
  /** Timestamp of the last settled action, used to add active time. */
  lastTickAt?: number;
  /** Wardens defeated so far. */
  cleared: number;
  /** HP restored per living party member between the last two rounds, for the battle log. */
  lastHeal?: number;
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
  /** Optional challenge run id (separate from Oath). */
  challengeId?: string | null;
  /** Daily Spire rotating rule id chosen from the date. */
  dailyRuleId?: string;
  /** True for later Daily attempts after the first scored try. */
  dailyPractice?: boolean;
  /** True when this Daily run replays an earlier date from the 7-day archive as practice. */
  dailyArchive?: boolean;
  /** Opening deck choice for the starter ('classic' or bond-unlocked 'alternate'). */
  starterLoadout?: StarterLoadoutId;
  /** Optional help toggles. Any active assist makes the run unscored. */
  assists?: AssistOptions;
  /** Current Wildkin request, completed requests and last result. */
  requests?: RequestState;
  /** Bond points earned during the battle that just ended (shown on rewards). */
  recentBondGains?: Record<string, number>;
  /** Bond levels reached during this run, newest last. */
  bondLevelUps?: BondLevelUp[];
  /** Milestones unlocked when this run finished. */
  newMilestones?: string[];
  /** Bond levels snapshotted at run start for signature card upgrades. */
  bondLevels?: Record<string, number>;
  /** Climb summary stats (damage, cards played, best card, bond earned). Optional for older saves. */
  stats?: RunStats;
  /** Bonus choices claimed after each cleared Summit leg. */
  summitBoons?: string[];
  /** True when a Summit leg was cleared and a boon must be picked before continuing. */
  pendingSummitBoon?: boolean;
  /** Cards and relics seen during this run (merged into Field Guide codex). */
  seenCards?: string[];
  seenRelics?: string[];
  /** Present only for a Warden Gauntlet run. Such runs never enter the Spire map or Summit. */
  gauntlet?: GauntletState;
  /** Extra Summit climbs started after beating the Warden (0 = base Spire). */
  summitLeg: number;
  /** Seeded twist active during the current Summit leg. Optional for older saves. */
  summitModifierId?: SummitModifierId;
  /** Open Warden's Cache stop on a Summit map, if any. */
  summitStop?: SummitStopVisit | null;
  /** Chosen option per event id, so later events can react to earlier choices. */
  eventChoices: Record<string, string>;
  /** Active Spire Pact ids accepted during this climb. */
  pacts?: string[];
  /** Forged held item ids created during this climb. */
  forgedRelics?: string[];
  /** True after the player forges a held item at a shop (once per run). */
  forgeUsed?: boolean;
  /** Active rare map landmark visit, if any. */
  landmarkVisit?: LandmarkVisit | null;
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
  /** Last turns of the final battle, kept after leaveReward clears `battle` so won-run recaps keep them. */
  finalBattleTurns?: RunRecapTurn[];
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

/** One line in a stored final-battle recap timeline. */
export interface RunRecapTurnEntry {
  kind: BattleLogKind;
  text: string;
  detail?: string;
}

/** One turn of a stored final-battle recap timeline. */
export interface RunRecapTurn {
  turn: number;
  entries: RunRecapTurnEntry[];
}

/** One deck card kept in a stored climb recap. */
export interface RunRecapDeckCard {
  cardId: string;
  upgraded: boolean;
  upgradePath?: UpgradePathId;
}

/** Compact saved recap for one finished climb, shown from the Climb log. */
export interface RunRecap {
  /** Deck cards at the end of the climb, capped. */
  deck: RunRecapDeckCard[];
  /** Node types completed on the final climb leg, in order. */
  route: NodeType[];
  /** Last few turns of the final battle, oldest first. */
  finalTurns: RunRecapTurn[];
  /** Climb report stats when the run tracked them. */
  stats?: RunStats;
  /** Active Summit twist when the climb ended on a Summit leg. */
  summitModifierId?: SummitModifierId;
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
  /** Total floors reached (13 = base Warden; higher in the Summit). Gauntlet entries store Wardens defeated (0–3). */
  floor: number;
  score: number;
  caught: number;
  relics: string[];
  party: string[];
  /** 0 = base Spire; 1+ = this run ended during that Summit leg. */
  summitLeg: number;
  /** Challenge run id, when this climb used an optional challenge. */
  challengeId?: string | null;
  /** Opening deck choice for the starter, so Replay can rebuild the same setup. */
  starterLoadout?: StarterLoadoutId;
  /** Active help toggles for an Assisted run, so Replay can rebuild the same setup. */
  assists?: AssistOptions;
  /** True for an unscored Daily practice attempt. */
  dailyPractice?: boolean;
  /** True when this Daily practice replayed a date from the Daily archive. */
  dailyArchive?: boolean;
  /** True for an unscored Assisted run. */
  assisted?: boolean;
  /** Cards in the deck when the climb ended (for milestones). */
  deckSize?: number;
  /** Wildkin in the active party when the climb ended (for milestones). */
  partySize?: number;
  /** Compact deck, route, stats and final-battle turns for the recap viewer. Missing in older saves. */
  recap?: RunRecap;
  /** True for a Warden Gauntlet entry. */
  gauntlet?: boolean;
  /** Elapsed gauntlet time in milliseconds (cleared runs only) for the Climb log and recap. */
  gauntletTimeMs?: number;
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
  /** Species caught in scored runs only (for catch milestones). */
  scoredCaughtSpecies: string[];
  /** Per-starter records (for the Field Guide). */
  starterRecords: Record<string, StarterRecord>;
  /** Highest Warden's Oath rank unlocked (0–10). */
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
  /** Best Warden Gauntlet score on this device. Omitted until a gauntlet finishes. */
  gauntletBestScore?: number;
  /** Fastest fully cleared Warden Gauntlet time in milliseconds. Omitted until a clear. */
  gauntletBestTimeMs?: number;
  /** Gauntlet runs finished on this device. */
  gauntletRuns?: number;
  /** Gauntlet runs cleared on this device. */
  gauntletClears?: number;
  /** Comfort and audio preferences. */
  settings: GameSettings;
  /** True after the first-run tutorial is finished or skipped. */
  tutorialDone: boolean;
  /** First-time tips the player has already seen. */
  seenTips: string[];
  /** Local milestones unlocked, keyed by milestone id with unlock timestamp. */
  milestones: Record<string, number>;
  /** Chosen profile title, as a milestone id. */
  equippedMilestone?: string;
  /** Bond progress per species id: total bond points earned. */
  bonds: Record<string, number>;
  /** Card ids seen at least once (Field Guide codex). */
  seenCards: string[];
  /** Relic ids seen at least once (Field Guide codex). */
  seenRelics: string[];
  /** Number of Daily attempts per UTC date; only the first attempt is scored. */
  dailyAttempts: Record<string, number>;
}

/** New run options. Omitted fields use random seed, no Oath and no daily flag. */
export interface StartRunOptions {
  seed?: number | null;
  oath?: number;
  isDaily?: boolean;
  dailyDate?: string;
  /** Optional challenge id (see challenges.ts). */
  challengeId?: string | null;
  /** Set by useGame for later Daily tries; later tries are practice only. */
  dailyPractice?: boolean;
  /** True when replaying an earlier Daily date from the archive as practice. */
  dailyArchive?: boolean;
  /** Opening deck choice for the starter. */
  loadout?: StarterLoadoutId;
  /** Optional help toggles. Any active assist makes the run unscored. */
  assists?: AssistOptions;
  /** Bond levels snapshot from meta, used for improved signature cards. */
  bondLevels?: Record<string, number>;
  /** Start a short Warden Gauntlet run instead of a Spire climb. */
  gauntlet?: boolean;
}

/** Data version written inside saves and exports. Storage key names stay v1 for compatibility. */
export const SAVE_VERSION = 7;
/** Highest Warden's Oath rank. */
export const MAX_OATH = 10;
/** Safety cap for Summit legs in saves and battle scaling. */
export const MAX_SUMMIT_LEG = 99;
/** Number of active climb slots a player can keep at once. */
export const MAX_RUN_SLOTS = 3;
export const MAX_PACTS = 6;
export const MAX_FORGE_USES = 1;
export const META_KEY = 'wildkin.meta.v1';
/** Legacy single-run key. Kept as a mirror of the first saved climb for old saves and tools. */
export const RUN_KEY = 'wildkin.run.v1';
/** All active climbs, stored as a JSON array of up to MAX_RUN_SLOTS runs. */
export const RUNS_KEY = 'wildkin.runs.v1';
/** Run id of the climb the player last had open. */
export const ACTIVE_RUN_KEY = 'wildkin.active-run.v1';
export const STARTING_GOLD = 40;
export const BASE_ENERGY = 3;
export const HAND_SIZE = 5;
export const CAPTURE_THRESHOLD = 0.3;
export const ACT_ROWS = 12; // 12 node rows + 1 boss row = 13 floors
