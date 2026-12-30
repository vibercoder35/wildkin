import { describe, expect, it } from 'vitest';
import { CARDS } from '../src/data/cards';
import { EVENTS } from '../src/data/events';
import { RELICS } from '../src/data/relics';
import { STORY_EVENTS } from '../src/data/storyEvents';
import {
  getActiveStoryLeads,
  getStoryChainEvents,
  getStoryEvents,
  isStoryContinuation,
  isStoryEvent,
} from '../src/game/stories';
import type { MysteryEventDef, MysteryOption, RunState } from '../src/game/types';

const EFFECT_KEYS = new Set([
  'gold',
  'healPartyPercent',
  'healPartyFlat',
  'hurtActivePercent',
  'maxHpGain',
  'upgradeRandomCards',
  'upgradeCards',
  'addRandomCard',
  'grantRelicId',
  'fullHealParty',
]);

const OPTION_CONDITION_KEYS = [
  'requiresSpecies',
  'requiresElement',
  'requiresRelicId',
  'requiresChoice',
  'minFloor',
  'maxFloor',
] as const;

function isUnconditional(option: MysteryOption): boolean {
  return OPTION_CONDITION_KEYS.every((key) => option[key] === undefined);
}

function chains(): Map<string, MysteryEventDef[]> {
  const map = new Map<string, MysteryEventDef[]>();
  for (const event of STORY_EVENTS) {
    const chainId = event.story?.chainId;
    if (!chainId) continue;
    const list = map.get(chainId) ?? [];
    list.push(event);
    map.set(chainId, list);
  }
  for (const list of map.values()) {
    list.sort((a, b) => (a.story?.step ?? 0) - (b.story?.step ?? 0));
  }
  return map;
}

function leadRun(eventChoices: Record<string, string>): Pick<RunState, 'eventChoices'> {
  return { eventChoices };
}

describe('multi-step story event data', () => {
  it('defines five chains of two or three linked events each', () => {
    const byChain = chains();
    expect(byChain.size).toBe(5);
    let total = 0;
    for (const [chainId, events] of byChain) {
      expect([2, 3]).toContain(events.length);
      expect(new Set(events.map((event) => event.id)).size).toBe(events.length);
      events.forEach((event, index) => {
        expect(event.story?.chainId).toBe(chainId);
        expect(event.story?.step).toBe(index + 1);
        expect(event.story?.totalSteps).toBe(events.length);
        expect(event.story?.chainTitle.length).toBeGreaterThan(0);
        expect(event.title.length).toBeGreaterThan(0);
        expect(event.description.length).toBeGreaterThan(0);
      });
      total += events.length;
    }
    expect(total).toBe(STORY_EVENTS.length);
    expect(STORY_EVENTS.length).toBeGreaterThanOrEqual(11);
    expect(STORY_EVENTS.length).toBeLessThanOrEqual(13);
    expect(getStoryEvents()).toHaveLength(STORY_EVENTS.length);
  });

  it('keeps every event id unique across the full event list and merges the 13 original events', () => {
    const ids = EVENTS.map((event) => event.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(EVENTS).toHaveLength(30);
    for (const storyEvent of STORY_EVENTS) {
      expect(EVENTS.some((event) => event.id === storyEvent.id)).toBe(true);
    }
  });

  it('chains every later step to a real option in the prior step and starts with no requiresChoice', () => {
    for (const events of chains().values()) {
      const first = events[0];
      expect(first.requiresChoice).toBeUndefined();
      expect(isStoryContinuation(first)).toBe(false);
      expect(isStoryEvent(first)).toBe(true);
      expect(first.story?.step).toBe(1);
      expect(first.minFloor).toBeGreaterThanOrEqual(2);

      for (let index = 1; index < events.length; index += 1) {
        const event = events[index];
        const previous = events[index - 1];
        expect(isStoryContinuation(event)).toBe(true);
        expect(event.requiresChoice).toBeDefined();
        expect(event.requiresChoice?.eventId).toBe(previous.id);
        const sourceOption = previous.options.find((option) => option.id === event.requiresChoice?.optionId);
        expect(sourceOption, `${event.id} must point to a real option in ${previous.id}`).toBeDefined();
        expect(event.story?.leadHint?.length ?? 0).toBeGreaterThan(0);
        expect(event.minFloor).toBeGreaterThanOrEqual(1);
        expect(event.maxFloor).toBeLessThanOrEqual(13);
        expect(event.maxFloor!).toBeGreaterThanOrEqual(event.minFloor!);
      }
    }
  });

  it('gives every story event at least two unconditional options with valid effects', () => {
    let itemGatedOptions = 0;
    for (const event of STORY_EVENTS) {
      expect(event.speciesId).toBeUndefined();
      expect(event.options.filter(isUnconditional).length).toBeGreaterThanOrEqual(2);
      expect(new Set(event.options.map((option) => option.id)).size).toBe(event.options.length);

      for (const option of event.options) {
        expect(option.label.length).toBeGreaterThan(0);
        expect(option.hint?.length ?? 0).toBeGreaterThan(0);
        expect(option.resultText.length).toBeGreaterThan(0);
        const keys = Object.keys(option.effects);
        expect(keys.length).toBeGreaterThan(0);
        for (const key of keys) {
          expect(EFFECT_KEYS.has(key), `unknown effect key ${key} in ${event.id}/${option.id}`).toBe(true);
        }
        const effects = option.effects;
        for (const key of [
          'gold',
          'healPartyPercent',
          'healPartyFlat',
          'hurtActivePercent',
          'maxHpGain',
          'upgradeRandomCards',
        ] as const) {
          const value = effects[key];
          if (value !== undefined) {
            expect(Number.isFinite(value), `${event.id}/${option.id} ${key} must be finite`).toBe(true);
            if (key !== 'gold') expect(value).toBeGreaterThan(0);
          }
        }
        if (option.requiresGold !== undefined) {
          expect(option.requiresGold).toBeGreaterThan(0);
        }
        if (effects.addRandomCard) {
          expect(['common', 'uncommon', 'rare']).toContain(effects.addRandomCard);
        }
        if (effects.grantRelicId) {
          expect(RELICS[effects.grantRelicId], `${event.id}/${option.id} unknown relic`).toBeDefined();
        }
        if (effects.upgradeCards) {
          const spec = effects.upgradeCards;
          expect(spec.cardId || spec.element || spec.speciesId).toBeTruthy();
          if (spec.cardId) expect(CARDS[spec.cardId]).toBeDefined();
          expect(spec.fallbackGold).toBeGreaterThan(0);
        }
        if (option.requiresRelicId) {
          expect(RELICS[option.requiresRelicId]).toBeDefined();
          itemGatedOptions += 1;
        }
      }
    }
    expect(itemGatedOptions).toBeGreaterThanOrEqual(1);
  });

  it('keeps every step reachable inside the two event rows of a map', () => {
    for (const events of chains().values()) {
      expect(events[0].minFloor).toBeLessThanOrEqual(4);
      expect(events[events.length - 1].minFloor).toBeLessThanOrEqual(6);
      expect(events[events.length - 1].maxFloor).toBeGreaterThanOrEqual(11);
      for (let index = 0; index < events.length - 1; index += 1) {
        const current = events[index];
        const next = events[index + 1];
        expect(next.requiresChoice?.eventId).toBe(current.id);
        // Every step after the first can be opened by the continuing option chosen before it.
        expect(current.maxFloor!).toBeGreaterThanOrEqual(next.minFloor!);
      }
    }
  });
});

describe('active story leads', () => {
  it('starts with no leads', () => {
    expect(getActiveStoryLeads(leadRun({}))).toEqual([]);
  });

  it('opens, advances and clears a lead through a full chain', () => {
    for (const [chainId, events] of chains().values()) {
      const choices: Record<string, string> = {};
      for (let index = 0; index < events.length; index += 1) {
        const event = events[index];
        const next = events[index + 1];
        if (next) {
          const continuingOptionId = next.requiresChoice?.optionId;
          expect(continuingOptionId).toBeDefined();
          choices[event.id] = continuingOptionId!;
          const leads = getActiveStoryLeads(leadRun(choices));
          const lead = leads.find((item) => item.chainId === chainId);
          expect(lead, `expected an active lead for ${chainId} after ${event.id}`).toBeDefined();
          expect(lead).toMatchObject({
            chainId,
            chainTitle: event.story?.chainTitle,
            nextStep: next.story?.step,
            totalSteps: events.length,
            nextTitle: next.title,
            leadHint: next.story?.leadHint,
          });
        } else {
          const finalContinuing = event.options.find((option) => option.id === choices[event.id]);
          expect(finalContinuing).toBeDefined();
          // Resolve the final step with any option: the chain must close.
          choices[event.id] = event.options[0].id;
          const leads = getActiveStoryLeads(leadRun(choices));
          expect(leads.some((item) => item.chainId === chainId)).toBe(false);
        }
      }
      expect(getActiveStoryLeads(leadRun(choices))).toEqual([]);
    }
  });

  it('returns no lead when the earlier choice does not continue the chain', () => {
    for (const events of chains().values()) {
      const first = events[0];
      const second = events[1];
      const continuingId = second.requiresChoice?.optionId;
      const nonContinuing = first.options.find((option) => option.id !== continuingId);
      expect(nonContinuing, `${first.id} should offer a non-continuing option`).toBeDefined();
      const leads = getActiveStoryLeads(leadRun({ [first.id]: nonContinuing!.id }));
      expect(leads.some((lead) => lead.chainId === first.story?.chainId)).toBe(false);
    }
  });

  it('keeps multiple active leads in chain order', () => {
    const byChain = [...chains().entries()];
    const choices: Record<string, string> = {};
    for (const [, events] of byChain) {
      choices[events[0].id] = events[1].requiresChoice!.optionId;
    }
    const leads = getActiveStoryLeads(leadRun(choices));
    expect(leads.map((lead) => lead.chainId)).toEqual(byChain.map(([chainId]) => chainId));
    expect(leads.every((lead) => lead.nextStep === 2)).toBe(true);
  });

  it('exposes chain lookup sorted by step', () => {
    for (const [chainId] of chains()) {
      const events = getStoryChainEvents(chainId);
      expect(events.length).toBeGreaterThanOrEqual(2);
      expect(events.map((event) => event.story?.step)).toEqual(events.map((_, index) => index + 1));
    }
    expect(getStoryChainEvents('missing-chain')).toEqual([]);
  });
});
