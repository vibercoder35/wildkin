import { CARDS } from '../data/cards';
import { MONSTERS } from '../data/monsters';
import { getCardStats } from './rules';
import { hashString } from './seed';
import type {
  ActiveRequest,
  CardType,
  CombatEvent,
  Element,
  RequestResultSummary,
  RequestState,
  RunState,
  StatusName,
} from './types';

export type RequestMetric = 'play_element' | 'play_type' | 'play_cards' | 'apply_status' | 'block' | 'heal';

export type RequestReward =
  | { type: 'bond'; amount: number }
  | { type: 'gold'; amount: number }
  | { type: 'upgradeSignature'; fallbackGold: number };

export interface WildkinRequestDef {
  id: string;
  speciesId: string;
  title: string;
  description: string;
  metric: RequestMetric;
  target: number;
  element?: Element;
  cardType?: CardType;
  status?: StatusName;
  reward: RequestReward;
  rewardLabel: string;
}

/**
 * One small battle request for each recruitable wildkin. Progress resets at the
 * start of each battle; winning the battle completes the request and pays out.
 * Rewards are bond points, gold, or one upgrade for that species' signature card.
 */
export const REQUESTS: WildkinRequestDef[] = [
  {
    id: 'emberkit_three_flames',
    speciesId: 'emberkit',
    title: 'Keep the Hearth Lit',
    description: 'Play 3 Fire cards in one battle.',
    metric: 'play_element',
    element: 'fire',
    target: 3,
    reward: { type: 'bond', amount: 3 },
    rewardLabel: '+3 bond',
  },
  {
    id: 'tidepaw_shell_wall',
    speciesId: 'tidepaw',
    title: 'Hold the Riverbank',
    description: 'Gain 15 Block in one battle.',
    metric: 'block',
    target: 15,
    reward: { type: 'gold', amount: 25 },
    rewardLabel: '+25 gold',
  },
  {
    id: 'mossling_patient_growth',
    speciesId: 'mossling',
    title: 'Grow Steady',
    description: 'Play 2 Skill cards in one battle.',
    metric: 'play_type',
    cardType: 'skill',
    target: 2,
    reward: { type: 'upgradeSignature', fallbackGold: 20 },
    rewardLabel: 'Upgrade a Mossling signature card',
  },
  {
    id: 'voltfin_storm_three',
    speciesId: 'voltfin',
    title: 'Spark Practice',
    description: 'Play 3 Electric cards in one battle.',
    metric: 'play_element',
    element: 'electric',
    target: 3,
    reward: { type: 'bond', amount: 3 },
    rewardLabel: '+3 bond',
  },
  {
    id: 'cindercub_smoke_sparks',
    speciesId: 'cindercub',
    title: 'Warm Little Paws',
    description: 'Apply Burn in one battle.',
    metric: 'apply_status',
    status: 'burn',
    target: 1,
    reward: { type: 'upgradeSignature', fallbackGold: 20 },
    rewardLabel: 'Upgrade a Cindercub signature card',
  },
  {
    id: 'bubblefin_deep_breath',
    speciesId: 'bubblefin',
    title: 'A Calm Deep Breath',
    description: 'Heal 5 HP in one battle.',
    metric: 'heal',
    target: 5,
    reward: { type: 'gold', amount: 25 },
    rewardLabel: '+25 gold',
  },
  {
    id: 'thistleback_briar_wall',
    speciesId: 'thistleback',
    title: 'Briar Wall',
    description: 'Gain 20 Block in one battle.',
    metric: 'block',
    target: 20,
    reward: { type: 'bond', amount: 3 },
    rewardLabel: '+3 bond',
  },
  {
    id: 'sparkit_quick_paws',
    speciesId: 'sparkit',
    title: 'Quick Paws',
    description: 'Play 4 cards in one battle.',
    metric: 'play_cards',
    target: 4,
    reward: { type: 'gold', amount: 25 },
    rewardLabel: '+25 gold',
  },
  {
    id: 'pyrelash_stoke_fire',
    speciesId: 'pyrelash',
    title: 'Stoke the Forge',
    description: 'Apply 3 Burn in one battle.',
    metric: 'apply_status',
    status: 'burn',
    target: 3,
    reward: { type: 'upgradeSignature', fallbackGold: 20 },
    rewardLabel: 'Upgrade a Pyrelash signature card',
  },
  {
    id: 'coralisk_hushing_song',
    speciesId: 'coralisk',
    title: 'Hushing Song',
    description: 'Apply 2 Weak in one battle.',
    metric: 'apply_status',
    status: 'weak',
    target: 2,
    reward: { type: 'bond', amount: 3 },
    rewardLabel: '+3 bond',
  },
  {
    id: 'bloomoth_quiet_garden',
    speciesId: 'bloomoth',
    title: 'Moonlit Garden',
    description: 'Play 3 Grass cards in one battle.',
    metric: 'play_element',
    element: 'grass',
    target: 3,
    reward: { type: 'upgradeSignature', fallbackGold: 20 },
    rewardLabel: 'Upgrade a Bloomoth signature card',
  },
  {
    id: 'zaprook_storm_wing',
    speciesId: 'zaprook',
    title: 'Storm Wing',
    description: 'Play 3 Electric cards in one battle.',
    metric: 'play_element',
    element: 'electric',
    target: 3,
    reward: { type: 'gold', amount: 25 },
    rewardLabel: '+25 gold',
  },
  {
    id: 'pebblit_firm_ground',
    speciesId: 'pebblit',
    title: 'Firm Ground',
    description: 'Gain 15 Block in one battle.',
    metric: 'block',
    target: 15,
    reward: { type: 'gold', amount: 25 },
    rewardLabel: '+25 gold',
  },
  {
    id: 'flurrin_soft_frost',
    speciesId: 'flurrin',
    title: 'Soft Frost',
    description: 'Apply 2 Weak in one battle.',
    metric: 'apply_status',
    status: 'weak',
    target: 2,
    reward: { type: 'bond', amount: 3 },
    rewardLabel: '+3 bond',
  },
  {
    id: 'cragshell_patient_shell',
    speciesId: 'cragshell',
    title: 'Patient Shell',
    description: 'Gain 20 Block in one battle.',
    metric: 'block',
    target: 20,
    reward: { type: 'upgradeSignature', fallbackGold: 20 },
    rewardLabel: 'Upgrade a Cragshell signature card',
  },
  {
    id: 'frostlynx_deep_snow',
    speciesId: 'frostlynx',
    title: 'Deep Snow',
    description: 'Play 3 Frost cards in one battle.',
    metric: 'play_element',
    element: 'frost',
    target: 3,
    reward: { type: 'gold', amount: 25 },
    rewardLabel: '+25 gold',
  },
];

export const REQUEST_IDS: string[] = REQUESTS.map((item) => item.id);

export function getRequestDef(id: string | null | undefined): WildkinRequestDef | null {
  if (!id) return null;
  return REQUESTS.find((item) => item.id === id) ?? null;
}

function ensureRequestState(run: RunState): RequestState {
  if (!run.requests) {
    run.requests = { active: null, completed: [], lastResult: null };
  }
  if (!Array.isArray(run.requests.completed)) run.requests.completed = [];
  if (run.requests.active === undefined) run.requests.active = null;
  if (run.requests.lastResult === undefined) run.requests.lastResult = null;
  return run.requests;
}

function partySpecies(run: RunState): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const member of [...run.party, ...run.reserve]) {
    if (!seen.has(member.speciesId)) {
      seen.add(member.speciesId);
      out.push(member.speciesId);
    }
  }
  return out;
}

/** Pick a request for a party species that has not finished its request yet. */
export function ensureActiveRequest(run: RunState): void {
  const state = ensureRequestState(run);
  if (state.active) return;
  const species = new Set(partySpecies(run));
  const completed = new Set(state.completed);
  const eligible = REQUESTS.filter((def) => species.has(def.speciesId) && !completed.has(def.id));
  if (eligible.length === 0) return;
  const index =
    hashString(`request:${run.seed}:${run.summitLeg ?? 0}:${run.path.length}:${state.completed.length}`) % eligible.length;
  const def = eligible[index];
  state.active = {
    defId: def.id,
    speciesId: def.speciesId,
    progress: 0,
    target: def.target,
    ready: false,
  };
}

/** Reset progress at the start of each battle. */
export function resetRequestForBattle(run: RunState): void {
  const state = ensureRequestState(run);
  const active = state.active;
  if (!active) return;
  const def = getRequestDef(active.defId);
  active.progress = 0;
  active.ready = false;
  if (def) active.target = def.target;
}

function addProgress(active: ActiveRequest, amount: number): void {
  if (amount <= 0) return;
  active.progress = Math.min(active.target, active.progress + amount);
}

/**
 * Advance the active Wildkin request from combat events. Call this before battle
 * victory rewards are granted so a request finished on the winning action can pay out.
 */
export function applyRequestEvents(run: RunState, events: CombatEvent[]): void {
  const state = ensureRequestState(run);
  const active = state.active;
  if (!active) return;
  const def = getRequestDef(active.defId);
  if (!def) return;

  for (const event of events) {
    if (event.type === 'victory') {
      if (active.progress >= active.target) active.ready = true;
      continue;
    }
    switch (def.metric) {
      case 'play_element':
        if (event.type === 'cardPlayed' && event.element === def.element) addProgress(active, 1);
        break;
      case 'play_type':
        if (event.type === 'cardPlayed' && event.cardType === def.cardType) addProgress(active, 1);
        break;
      case 'play_cards':
        if (event.type === 'cardPlayed') addProgress(active, 1);
        break;
      case 'apply_status':
        if (event.type === 'status' && event.target === 'enemy' && event.status === def.status) {
          addProgress(active, Math.max(1, event.amount));
        }
        break;
      case 'block':
        if (event.type === 'block' && event.target === 'player') addProgress(active, event.amount);
        break;
      case 'heal':
        if (event.type === 'heal' && event.target === 'player') addProgress(active, event.amount);
        break;
    }
  }
}

export function getRequestProgressText(active: ActiveRequest | null | undefined): string {
  if (!active) return '';
  const current = Math.max(0, Math.min(active.target, active.progress));
  return `${current} / ${active.target}`;
}

/**
 * Apply the completed request's reward, record it and clear the active slot.
 * Returns the summary shown on the reward screen, or null when nothing is ready.
 */
export function claimCompletedRequest(run: RunState, events: CombatEvent[]): RequestResultSummary | null {
  const state = ensureRequestState(run);
  const active = state.active;
  if (!active || !active.ready || active.progress < active.target) return null;
  const def = getRequestDef(active.defId);
  if (!def) return null;

  const speciesName = MONSTERS[def.speciesId]?.name ?? active.speciesId;
  let rewardText: string;

  switch (def.reward.type) {
    case 'bond': {
      events.push({ type: 'bond', speciesId: def.speciesId, amount: def.reward.amount, label: def.title });
      rewardText = `+${def.reward.amount} bond with ${speciesName}`;
      break;
    }
    case 'gold': {
      run.gold += def.reward.amount;
      run.goldEarned += def.reward.amount;
      rewardText = `+${def.reward.amount} gold`;
      break;
    }
    case 'upgradeSignature': {
      const signatures = new Set(MONSTERS[def.speciesId]?.signatureCards ?? []);
      const target = run.deck.find((card) => {
        if (card.upgraded) return false;
        if (!signatures.has(card.cardId)) return false;
        return CARDS[card.cardId]?.monsterId === def.speciesId;
      });
      if (target) {
        target.upgraded = true;
        const stats = getCardStats(getCardDefForRequest(target.cardId), true);
        rewardText = `${stats.name} upgraded`;
      } else {
        run.gold += def.reward.fallbackGold;
        run.goldEarned += def.reward.fallbackGold;
        rewardText = `+${def.reward.fallbackGold} gold (no signature card left to upgrade)`;
      }
      break;
    }
  }

  const summary: RequestResultSummary = {
    defId: def.id,
    speciesId: def.speciesId,
    title: def.title,
    rewardText,
  };
  state.completed = state.completed.includes(def.id) ? state.completed : [...state.completed, def.id];
  state.active = null;
  state.lastResult = summary;
  return summary;
}

function getCardDefForRequest(cardId: string) {
  const def = CARDS[cardId];
  if (!def) throw new Error(`Unknown request card: ${cardId}`);
  return def;
}

/** Short line for UI: species name plus request title. */
export function getRequestOwnerName(def: WildkinRequestDef): string {
  return MONSTERS[def.speciesId]?.name ?? def.speciesId;
}
