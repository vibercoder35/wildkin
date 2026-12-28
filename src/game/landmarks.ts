import { CARDS, REWARD_CARD_IDS } from '../data/cards';
import { MONSTERS } from '../data/monsters';
import { assistPartyMaxHp } from './assists';
import { isSignatureCardBondUpgraded } from './progression';
import { randomPick, randomUniquePick } from './rng';
import type {
  CardInstance,
  CombatEvent,
  LandmarkKind,
  LandmarkVisit,
  RunState,
} from './types';

export interface LandmarkChoice {
  id: string;
  label: string;
  hint: string;
  requiresGold?: number;
  affordable: boolean;
}

export interface LandmarkResult {
  run: RunState;
  events: CombatEvent[];
}

const NEST_GOLD = 32;
const WELL_GOLD_COST = 30;
const WELL_GOLD_MAX_HP = 6;
const WELL_BLOOD_MAX_HP = 8;
const WELL_LEAVE_HEAL_PERCENT = 10;

function elementLabel(element: string): string {
  return element.length > 0 ? `${element[0].toUpperCase()}${element.slice(1)}` : element;
}

function isRecruitableWild(speciesId: string): boolean {
  const def = MONSTERS[speciesId];
  return Boolean(def && def.role === 'wild' && def.recruitable);
}

function nestSpeciesPool(run: RunState): string[] {
  const allWild = Object.values(MONSTERS)
    .filter((def) => def.role === 'wild' && def.recruitable)
    .map((def) => def.id);
  if (run.challengeId === 'mono_element') {
    const starterElement = MONSTERS[run.starterId]?.element;
    const allowed = allWild.filter((id) => MONSTERS[id]?.element === starterElement);
    if (allowed.length > 0) return allowed;
  }
  return allWild;
}

function markCardSeen(run: RunState, cardId: string): void {
  if (!CARDS[cardId]) return;
  if (!run.seenCards) run.seenCards = [];
  if (!run.seenCards.includes(cardId)) run.seenCards.push(cardId);
}

function addSeen(run: RunState, speciesId: string): void {
  if (!run.seenSpecies.includes(speciesId)) run.seenSpecies.push(speciesId);
}

/** Create the unresolved visit state for a rare landmark stop. Advances run RNG for nests. */
export function createLandmarkVisit(run: RunState, nodeId: string, kind: LandmarkKind): LandmarkVisit {
  if (kind === 'nest') {
    const options = randomUniquePick(run, nestSpeciesPool(run), 3);
    return { nodeId, kind, resolved: false, wildkinOptions: options };
  }
  return { nodeId, kind, resolved: false };
}

/** Choices and hints for an open landmark, filtered by affordability and resolved state. */
export function getLandmarkChoices(run: RunState, visit: LandmarkVisit): LandmarkChoice[] {
  if (visit.resolved) return [];

  switch (visit.kind) {
    case 'nest': {
      const choices: LandmarkChoice[] = [];
      for (const speciesId of visit.wildkinOptions ?? []) {
        if (!isRecruitableWild(speciesId)) continue;
        const def = MONSTERS[speciesId];
        choices.push({
          id: `catch:${speciesId}`,
          label: `Catch ${def.name}`,
          hint: `${elementLabel(def.element)} wildkin. Joins your party or reserve and adds its 4 signature cards.`,
          affordable: true,
        });
      }
      choices.push({
        id: 'bond',
        label: 'Take a nest blessing',
        hint: 'Gain +2 bond with each distinct species in your party.',
        affordable: true,
      });
      choices.push({
        id: 'gold',
        label: 'Take the nest’s stash',
        hint: `Gain ${NEST_GOLD} gold.`,
        affordable: true,
      });
      return choices;
    }
    case 'well': {
      return [
        {
          id: 'gold',
          label: `Give ${WELL_GOLD_COST} gold to the Star Well`,
          hint: `Every party member gains +${WELL_GOLD_MAX_HP} max HP and heals ${WELL_GOLD_MAX_HP} HP.`,
          requiresGold: WELL_GOLD_COST,
          affordable: run.gold >= WELL_GOLD_COST,
        },
        {
          id: 'blood',
          label: 'Offer 15% of your active wildkin’s max HP',
          hint: `Your active wildkin loses 15% max HP, stopping at 1 HP. Every party member gains +${WELL_BLOOD_MAX_HP} max HP and heals ${WELL_BLOOD_MAX_HP} HP.`,
          affordable: run.party.length > 0,
        },
        {
          id: 'leave',
          label: 'Drink and rest by the well',
          hint: `Heal ${WELL_LEAVE_HEAL_PERCENT}% max HP for every party member.`,
          affordable: true,
        },
      ];
    }
    case 'shrine': {
      return [
        {
          id: 'duplicate',
          label: 'Duplicate a card',
          hint: 'Add a copy of one card to your deck. Upgrades are copied.',
          affordable: true,
        },
        {
          id: 'transform',
          label: 'Transform a card',
          hint: 'Replace one card with a random card of the same rarity. Starter and special cards become a random reward card.',
          affordable: true,
        },
      ];
    }
    default:
      return [];
  }
}

/**
 * Resolve one landmark choice on a cloned run. Invalid, locked, or resolved
 * choices return the run unchanged. The run stays in the `landmark` phase so
 * the UI can show the result; the parent engine completes the node on continue.
 */
export function resolveLandmarkOption(run: RunState, optionId: string, cardUid?: string): LandmarkResult {
  const unchanged: LandmarkResult = { run, events: [] };
  if (run.phase !== 'landmark') return unchanged;
  const visit = run.landmarkVisit;
  if (!visit || visit.resolved) return unchanged;
  const choice = getLandmarkChoices(run, visit).find((item) => item.id === optionId);
  if (!choice || !choice.affordable) return unchanged;

  const next = structuredClone(run);
  const events: CombatEvent[] = [];
  let resultText = '';
  let rewardCardId: string | undefined;
  let usedCardUid = cardUid;

  switch (next.landmarkVisit!.kind) {
    case 'nest': {
      if (optionId.startsWith('catch:')) {
        const speciesId = optionId.slice('catch:'.length);
        if (!(next.landmarkVisit!.wildkinOptions ?? []).includes(speciesId) || !isRecruitableWild(speciesId)) {
          return unchanged;
        }
        const def = MONSTERS[speciesId];
        const maxHp = assistPartyMaxHp(def.maxHp, next.assists);
        const hp = Math.max(1, Math.round(maxHp * 0.5));
        const memberUid = `m${next.nextUid}`;
        next.nextUid += 1;
        const joinedParty = next.party.length < 3;
        const member = { uid: memberUid, speciesId, hp, maxHp };
        if (joinedParty) next.party.push(member);
        else next.reserve.push(member);

        let addedCards = 0;
        for (const cardId of def.signatureCards) {
          if (!CARDS[cardId]) continue;
          next.deck.push({
            uid: `c${next.nextUid}`,
            cardId,
            upgraded: isSignatureCardBondUpgraded(next, cardId),
          });
          next.nextUid += 1;
          addedCards += 1;
          markCardSeen(next, cardId);
        }
        addSeen(next, speciesId);
        if (!next.caughtSpecies.includes(speciesId)) next.caughtSpecies.push(speciesId);
        next.totalCaught += 1;
        events.push({ type: 'bond', speciesId, amount: 2, label: 'New recruit' });
        resultText = `You welcome ${def.name} from the Wildkin Nest. It joins your ${
          joinedParty ? 'party' : 'reserve'
        } and adds ${addedCards} signature cards to your deck.`;
      } else if (optionId === 'bond') {
        const species = Array.from(new Set(next.party.map((member) => member.speciesId)));
        for (const speciesId of species) {
          events.push({ type: 'bond', speciesId, amount: 2, label: 'Nest gift' });
        }
        resultText =
          species.length > 0
            ? 'The nest’s warmth settles over your party. Each party species gains +2 bond.'
            : 'The nest’s warmth settles over you, though no wildkin is beside you to share it.';
      } else if (optionId === 'gold') {
        next.gold += NEST_GOLD;
        next.goldEarned += NEST_GOLD;
        resultText = `You gather the nest’s hidden stash: +${NEST_GOLD} gold.`;
      } else {
        return unchanged;
      }
      break;
    }

    case 'well': {
      if (optionId === 'gold') {
        next.gold -= WELL_GOLD_COST;
        for (const member of next.party) {
          member.maxHp += WELL_GOLD_MAX_HP;
          member.hp = Math.min(member.maxHp, member.hp + WELL_GOLD_MAX_HP);
        }
        resultText = `Your ${WELL_GOLD_COST} gold sinks into the Star Well. Every party member gains +${WELL_GOLD_MAX_HP} max HP and heals ${WELL_GOLD_MAX_HP} HP.`;
      } else if (optionId === 'blood') {
        const target = next.party.find((member) => member.hp > 0) ?? next.party[0];
        if (!target) return unchanged;
        const before = target.hp;
        const dmg = Math.max(1, Math.round(target.maxHp * 0.15));
        target.hp = Math.max(1, target.hp - dmg);
        const lost = Math.max(0, before - target.hp);
        for (const member of next.party) {
          member.maxHp += WELL_BLOOD_MAX_HP;
          member.hp = Math.min(member.maxHp, member.hp + WELL_BLOOD_MAX_HP);
        }
        const targetName = MONSTERS[target.speciesId]?.name ?? target.speciesId;
        resultText = `${targetName} gives ${lost} HP to the Star Well. Every party member gains +${WELL_BLOOD_MAX_HP} max HP and heals ${WELL_BLOOD_MAX_HP} HP.`;
      } else if (optionId === 'leave') {
        for (const member of next.party) {
          const heal = Math.max(1, Math.round((member.maxHp * WELL_LEAVE_HEAL_PERCENT) / 100));
          member.hp = Math.min(member.maxHp, member.hp + heal);
        }
        resultText = `You drink from the Star Well and rest a moment. Every party member recovers ${WELL_LEAVE_HEAL_PERCENT}% of max HP.`;
      } else {
        return unchanged;
      }
      break;
    }

    case 'shrine': {
      if (!usedCardUid) return unchanged;
      const card = next.deck.find((item) => item.uid === usedCardUid);
      if (!card) return unchanged;
      const oldDef = CARDS[card.cardId];
      if (!oldDef) return unchanged;

      if (optionId === 'duplicate') {
        const copy: CardInstance = {
          uid: `c${next.nextUid}`,
          cardId: card.cardId,
          upgraded: card.upgraded,
          ...(card.upgradePath ? { upgradePath: card.upgradePath } : {}),
        };
        next.nextUid += 1;
        next.deck.push(copy);
        markCardSeen(next, copy.cardId);
        resultText = `The Card Shrine copies ${oldDef.name}${card.upgraded ? ' (upgraded)' : ''} into your deck.`;
      } else if (optionId === 'transform') {
        const sameRarity = REWARD_CARD_IDS.filter((id) => CARDS[id]?.rarity === oldDef.rarity);
        let pool = sameRarity.filter((id) => id !== card.cardId);
        if (pool.length === 0) pool = sameRarity;
        if (pool.length === 0) pool = REWARD_CARD_IDS.filter((id) => id !== card.cardId);
        if (pool.length === 0) pool = [...REWARD_CARD_IDS];
        if (pool.length === 0) return unchanged;
        const newCardId = randomPick(next, pool);
        const newDef = CARDS[newCardId];
        card.cardId = newCardId;
        rewardCardId = newCardId;
        markCardSeen(next, newCardId);
        resultText = `The Card Shrine reshapes ${oldDef.name} into ${newDef.name}.`;
      } else {
        return unchanged;
      }
      break;
    }

    default:
      return unchanged;
  }

  const resolvedVisit: LandmarkVisit = {
    ...next.landmarkVisit!,
    resolved: true,
    chosenOptionId: optionId,
    resultText,
    ...(usedCardUid ? { cardUid: usedCardUid } : {}),
  };
  if (rewardCardId) resolvedVisit.rewardCardId = rewardCardId;
  next.landmarkVisit = resolvedVisit;
  return { run: next, events };
}
