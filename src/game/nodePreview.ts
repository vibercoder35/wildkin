import { EARLY_WILD_IDS, ELITE_IDS, LATE_WILD_IDS, MONSTERS } from '../data/monsters';
import { getMapBossSpecies } from './map';
import { GATEKEEPER_REWARDS, getGatekeeperSpecies } from './gatekeeper';
import { ELEMENT_INFO, getEffectiveness } from './rules';
import type { Element, MapNode, MonsterRole, RunState } from './types';

export interface NodePreviewEncounter {
  speciesId: string;
  name: string;
  element: Element;
  role: MonsterRole;
}

export interface NodePreviewMatchup {
  /** Encounter elements that deal 1.5× damage to at least one party member. */
  weak: Element[];
  /** Encounter elements that deal 0.75× damage to at least one party member. */
  resisted: Element[];
}

export interface NodePreview {
  nodeId: string;
  type: MapNode['type'];
  heading: string;
  summary: string;
  encounters: NodePreviewEncounter[];
  elements: Element[];
  matchup: NodePreviewMatchup;
  notes: string[];
  rewards: string[];
}

/** Wild species pool for a map row, filtered for the One Note challenge. */
export function getWildPoolForNode(
  run: Pick<RunState, 'challengeId' | 'starterId'>,
  row: number,
): string[] {
  const pool = row <= 4 ? EARLY_WILD_IDS : LATE_WILD_IDS;
  if (run.challengeId === 'mono_element') {
    const starterElement = MONSTERS[run.starterId]?.element;
    const allowed = pool.filter((id) => MONSTERS[id]?.element === starterElement);
    if (allowed.length > 0) return [...allowed];
  }
  return [...pool];
}

function encounterFor(speciesId: string): NodePreviewEncounter | null {
  const def = MONSTERS[speciesId];
  if (!def) return null;
  return { speciesId: def.id, name: def.name, element: def.element, role: def.role };
}

function compact<T>(list: Array<T | null>): T[] {
  return list.filter((item): item is T => item !== null);
}

function uniqueElements(encounters: NodePreviewEncounter[]): Element[] {
  const out: Element[] = [];
  for (const item of encounters) {
    if (!out.includes(item.element)) out.push(item.element);
  }
  return out;
}

function computeMatchup(run: Pick<RunState, 'party'>, enemyElements: Element[]): NodePreviewMatchup {
  const partyElements = run.party
    .map((member) => MONSTERS[member.speciesId]?.element)
    .filter((element): element is Element => Boolean(element));
  const weak: Element[] = [];
  const resisted: Element[] = [];
  for (const enemyElement of enemyElements) {
    if (partyElements.some((partyElement) => getEffectiveness(enemyElement, partyElement) === 'super')) {
      weak.push(enemyElement);
    }
    if (partyElements.some((partyElement) => getEffectiveness(enemyElement, partyElement) === 'resisted')) {
      resisted.push(enemyElement);
    }
  }
  return { weak, resisted };
}

function matchupNotes(matchup: NodePreviewMatchup): string[] {
  const notes: string[] = [];
  if (matchup.weak.length > 0) {
    notes.push(
      `Weak to ${matchup.weak.map((element) => ELEMENT_INFO[element].label).join(', ')} — these attacks deal 1.5× damage to at least one party member.`,
    );
  }
  if (matchup.resisted.length > 0) {
    notes.push(
      `Your party resists ${matchup.resisted.map((element) => ELEMENT_INFO[element].label).join(', ')} — these attacks deal 0.75× damage.`,
    );
  }
  return notes;
}

/**
 * Read-only preview of what likely waits at a map node. It never advances the
 * run random state, so opening the map cannot change encounters.
 */
export function getNodePreview(run: RunState, node: MapNode): NodePreview {
  const row = node.row;
  let heading = '';
  let summary = '';
  let encounters: NodePreviewEncounter[] = [];
  const rewards: string[] = [];

  switch (node.type) {
    case 'wild': {
      const pool = getWildPoolForNode(run, row);
      encounters = compact(pool.map(encounterFor));
      heading = 'Wild encounter pool';
      summary =
        row <= 4
          ? 'Early wild wildkin roam floors 1–5. One of these appears at random.'
          : 'Late wild wildkin roam floors 6–11. One of these appears at random.';
      rewards.push('Win for gold and a card choice. Catch below 30% HP to recruit.');
      break;
    }
    case 'elite': {
      encounters = compact(ELITE_IDS.map(encounterFor));
      heading = 'Trainer elite pool';
      summary = 'One trainer elite from this pool waits here.';
      rewards.push('Rewards: extra gold, a held item and a rarer card choice.');
      break;
    }
    case 'boss': {
      encounters = compact([getMapBossSpecies(run.map)].map(encounterFor));
      heading = 'Grove Warden';
      summary = 'One of the Grove Wardens waits at the crown of the Spire.';
      rewards.push('Defeat the Warden to finish the climb and unlock the next step.');
      break;
    }
    case 'gatekeeper': {
      encounters = compact([getGatekeeperSpecies(run.seed)].map(encounterFor));
      heading = 'Gatekeeper';
      summary = 'A seasoned elite trainer guards floor 7. Every path passes through this stop.';
      rewards.push(GATEKEEPER_REWARDS);
      break;
    }
    case 'rest': {
      heading = 'Rest site';
      summary = 'A quiet place to recover or sharpen your deck.';
      rewards.push('Heal the party, or upgrade one card.');
      break;
    }
    case 'shop': {
      heading = 'Wandering shop';
      summary = 'A fixed stock of helpful goods for this stop.';
      rewards.push('Held items, cards, and one card removal for gold.');
      break;
    }
    case 'event': {
      heading = 'Mystery event';
      summary = 'Something strange waits in the roots. Its choice depends on your party.';
      rewards.push('Outcomes vary. Some cost gold or health; some grant power.');
      break;
    }
    case 'nest': {
      heading = 'Wildkin Nest';
      summary = 'Three wildkin wait in a warm hollow. Choose one to catch, or take a bond blessing or gold.';
      rewards.push('Catch one of three wildkin, or take +2 bond for each party species or 32 gold.');
      break;
    }
    case 'well': {
      heading = 'Star Well';
      summary = 'A fallen star glows under the water. Trade gold or HP for a small lasting boon.';
      rewards.push(
        'Give 30 gold for +6 max HP per party member, offer 15% of your active wildkin’s max HP for +8 max HP, or rest for 10% healing.',
      );
      break;
    }
    case 'shrine': {
      heading = 'Card Shrine';
      summary = 'A quiet stone draws out the shape of a card. Duplicate one card or reshape it into another.';
      rewards.push(
        'Duplicate a card (upgrades are copied), or transform it into a random card of the same rarity (starter and special cards become a random reward card).',
      );
      break;
    }
    case 'cache': {
      heading = 'Warden’s Cache';
      summary = 'A Summit-only vault left by a past Warden. Pick one gift before you climb on.';
      rewards.push('Choose one of three Summit boons: healing, max HP, gold, card upgrades or a held item.');
      break;
    }
  }

  const elements = uniqueElements(encounters);
  const matchup = computeMatchup(run, elements);
  const notes = matchupNotes(matchup);

  if (node.type === 'wild' && run.challengeId === 'mono_element') {
    notes.unshift('One Note challenge: only wildkin that share your starter’s element can appear or be caught.');
  }

  return {
    nodeId: node.id,
    type: node.type,
    heading,
    summary,
    encounters,
    elements,
    matchup,
    notes,
    rewards,
  };
}
