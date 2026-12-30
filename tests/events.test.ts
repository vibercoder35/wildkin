import { describe, expect, it } from 'vitest';
import { CARDS } from '../src/data/cards';
import { EVENTS } from '../src/data/events';
import { MONSTERS } from '../src/data/monsters';
import { getMonsterDef } from '../src/game/rules';
import {
  chooseEventOption,
  createRun,
  getEventOptionAvailable,
  getVisibleEventOptions,
  leaveEvent,
  selectNode,
} from '../src/game/run';
import type { CardInstance, MapNode, MysteryEventDef, MysteryOption, RunState } from '../src/game/types';

/* ----------------------------- Helpers ---------------------------- */

function eventDef(id: string): MysteryEventDef {
  const def = EVENTS.find((event) => event.id === id);
  if (!def) throw new Error(`Unknown event: ${id}`);
  return def;
}

function optionOf(eventId: string, optionId: string): MysteryOption {
  const option = eventDef(eventId).options.find((item) => item.id === optionId);
  if (!option) throw new Error(`Unknown option ${optionId} in ${eventId}`);
  return option;
}

/** Create a base run from a known seed and return its event node on a given 1-based floor. */
function eventNodeAt(seed: number, floor: number): { base: RunState; node: MapNode } {
  const base = createRun('emberkit', { seed });
  const node = Object.values(base.map.nodes).find((item) => item.type === 'event' && item.row + 1 === floor);
  if (!node) throw new Error(`Seed ${seed} has no event node on floor ${floor}`);
  return { base, node };
}

/** Put a run directly into an event visit on a real event node at the given floor. */
function eventRun(seed: number, floor: number, eventId: string): RunState {
  const { base, node } = eventNodeAt(seed, floor);
  const run = structuredClone(base);
  run.phase = 'event';
  run.currentNodeId = node.id;
  run.eventVisit = { eventId, resolved: false };
  run.seenEventIds = [eventId];
  return run;
}

/** Make an event node available as the next map choice (path ends on one of its predecessors). */
function readyForEventNode(seed: number, floor: number): { run: RunState; node: MapNode } {
  const { base, node } = eventNodeAt(seed, floor);
  const prevId = node.prev[0];
  if (!prevId) throw new Error('Event node has no predecessor');
  const run = structuredClone(base);
  run.phase = 'map';
  run.currentNodeId = null;
  run.eventVisit = null;
  run.path = [prevId];
  return { run, node };
}

function withSpecies(run: RunState, speciesId: string, where: 'party' | 'reserve' = 'party'): RunState {
  const def = getMonsterDef(speciesId);
  const next = structuredClone(run);
  const member = { uid: `test-${speciesId}`, speciesId, hp: def.maxHp, maxHp: def.maxHp };
  if (where === 'party') next.party.push(member);
  else next.reserve.push(member);
  return next;
}

function withSignatureCards(run: RunState, speciesId: string, upgraded = false): RunState {
  const def = getMonsterDef(speciesId);
  const next = structuredClone(run);
  def.signatureCards.forEach((cardId, index) => {
    next.deck.push({ uid: `sig-${speciesId}-${index}`, cardId, upgraded });
  });
  return next;
}

function visibleOptionIds(run: RunState, def: MysteryEventDef): string[] {
  return getVisibleEventOptions(run, def).map((option) => option.id);
}

function isSignatureCardOf(card: CardInstance, speciesId: string): boolean {
  return MONSTERS[speciesId]?.signatureCards.includes(card.cardId) ?? false;
}

/* --------------------- Conditional option visibility ---------------- */

describe('reactive event options', () => {
  it('keeps unconditional options visible and hides conditional options until met', () => {
    const def = eventDef('whispering_spring');
    const run = eventRun(5, 6, def.id);
    const visible = visibleOptionIds(run, def);

    expect(visible).toEqual(expect.arrayContaining(['drink', 'offer_coin', 'ask_gift']));
    expect(visible).not.toContain('water_listen');
    expect(visible).not.toContain('tide_echo');
    expect(getEventOptionAvailable(run, optionOf(def.id, 'drink'))).toBe(true);
    expect(getEventOptionAvailable(run, optionOf(def.id, 'water_listen'))).toBe(false);
    expect(getEventOptionAvailable(run, optionOf(def.id, 'tide_echo'))).toBe(false);
  });

  it('reveals element options when a party or reserve wildkin has that element', () => {
    const def = eventDef('whispering_spring');
    const base = eventRun(5, 6, def.id);

    // Emberkit is Fire, and the reserve counts as owned.
    const withWaterReserve = withSpecies(base, 'bubblefin', 'reserve');
    expect(visibleOptionIds(withWaterReserve, def)).toContain('water_listen');
    expect(getEventOptionAvailable(withWaterReserve, optionOf(def.id, 'water_listen'))).toBe(true);
    expect(visibleOptionIds(withWaterReserve, def)).not.toContain('tide_echo');

    // Grass option on the shrine reacts to a Grass reserve member too.
    const shrine = eventDef('mossy_shrine');
    const shrineRun = eventRun(5, 6, shrine.id);
    expect(visibleOptionIds(shrineRun, shrine)).not.toContain('leaf_wreath');
    const withGrassReserve = withSpecies(shrineRun, 'thistleback', 'reserve');
    expect(visibleOptionIds(withGrassReserve, shrine)).toContain('leaf_wreath');
    expect(getEventOptionAvailable(withGrassReserve, optionOf(shrine.id, 'leaf_wreath'))).toBe(true);
  });

  it('reveals relic options only when the matching held item is owned', () => {
    const spring = eventDef('whispering_spring');
    const springRun = eventRun(5, 6, spring.id);
    const withLocket = structuredClone(springRun);
    withLocket.relics = ['tide_locket'];
    expect(visibleOptionIds(withLocket, spring)).toContain('tide_echo');
    expect(getEventOptionAvailable(withLocket, optionOf(spring.id, 'tide_echo'))).toBe(true);

    const satchel = eventDef('lost_satchel');
    const satchelRun = eventRun(5, 6, satchel.id);
    expect(visibleOptionIds(satchelRun, satchel)).not.toContain('notes_map');
    const withNotes = structuredClone(satchelRun);
    withNotes.relics = ['field_notes'];
    expect(visibleOptionIds(withNotes, satchel)).toContain('notes_map');
    expect(getEventOptionAvailable(withNotes, optionOf(satchel.id, 'notes_map'))).toBe(true);
  });

  it('reveals species options only when that species is owned in party or reserve', () => {
    const def = eventDef('lost_satchel');
    const base = eventRun(5, 6, def.id);
    expect(visibleOptionIds(base, def)).not.toContain('sparkit_seams');

    const withReserveSparkit = withSpecies(base, 'sparkit', 'reserve');
    expect(visibleOptionIds(withReserveSparkit, def)).toContain('sparkit_seams');
    expect(getEventOptionAvailable(withReserveSparkit, optionOf(def.id, 'sparkit_seams'))).toBe(true);
  });

  it('reveals earlier-choice options only after the matching choice was made', () => {
    const shrine = eventDef('mossy_shrine');
    const baseShrine = eventRun(5, 6, shrine.id);
    expect(visibleOptionIds(baseShrine, shrine)).not.toContain('spared_bramble');
    expect(getEventOptionAvailable(baseShrine, optionOf(shrine.id, 'spared_bramble'))).toBe(false);

    const spared = structuredClone(baseShrine);
    spared.eventChoices = { lost_satchel: 'leave_it' };
    expect(visibleOptionIds(spared, shrine)).toContain('spared_bramble');
    expect(getEventOptionAvailable(spared, optionOf(shrine.id, 'spared_bramble'))).toBe(true);

    const opened = structuredClone(baseShrine);
    opened.eventChoices = { lost_satchel: 'open_satchel' };
    expect(visibleOptionIds(opened, shrine)).not.toContain('spared_bramble');

    const merchant = eventDef('wandering_merchant');
    const merchantRun = eventRun(5, 11, merchant.id);
    expect(visibleOptionIds(merchantRun, merchant)).not.toContain('shrine_tale');
    const prayed = structuredClone(merchantRun);
    prayed.eventChoices = { mossy_shrine: 'pray' };
    expect(visibleOptionIds(prayed, merchant)).toContain('shrine_tale');
    expect(getEventOptionAvailable(prayed, optionOf(merchant.id, 'shrine_tale'))).toBe(true);
  });

  it('applies floor windows to options and keeps gold-only locks visible but unavailable', () => {
    const merchant = eventDef('wandering_merchant');
    const scroll = optionOf(merchant.id, 'late_scroll');

    // Floor 2 is below minFloor 7 even with plenty of gold.
    const early = eventRun(5, 6, merchant.id);
    early.gold = 100;
    expect(visibleOptionIds(early, merchant)).not.toContain('late_scroll');
    expect(getEventOptionAvailable(early, scroll)).toBe(false);

    // Floor 7 opens the option; gold is a separate, visible lock.
    const late = eventRun(5, 11, merchant.id);
    late.gold = 39;
    expect(visibleOptionIds(late, merchant)).toContain('late_scroll');
    expect(getEventOptionAvailable(late, scroll)).toBe(false);
    late.gold = 40;
    expect(getEventOptionAvailable(late, scroll)).toBe(true);

    // Direct floor-window check, including maxFloor, with a synthetic option.
    const windowedDef: MysteryEventDef = {
      id: 'test_floor_window',
      title: 'Test',
      description: 'Test description',
      options: [
        {
          id: 'mid',
          label: 'Mid only',
          minFloor: 4,
          maxFloor: 5,
          effects: { gold: 5 },
          resultText: 'Mid.',
        },
      ],
    };
    const floor2 = eventRun(5, 6, merchant.id);
    const floor5 = eventRun(13, 5, merchant.id);
    const floor7 = eventRun(5, 11, merchant.id);
    const mid = windowedDef.options[0];
    expect(getVisibleEventOptions(floor2, windowedDef)).toHaveLength(0);
    expect(getVisibleEventOptions(floor5, windowedDef).map((option) => option.id)).toEqual(['mid']);
    expect(getVisibleEventOptions(floor7, windowedDef)).toHaveLength(0);
    expect(getEventOptionAvailable(floor5, mid)).toBe(true);
    expect(getEventOptionAvailable(floor2, mid)).toBe(false);
    expect(getEventOptionAvailable(floor7, mid)).toBe(false);

    // The legacy numeric overload still checks gold only.
    expect(getEventOptionAvailable(late, 40)).toBe(true);
    expect(getEventOptionAvailable(late, 41)).toBe(false);
  });
});

/* ------------------------ Choosing and leaving --------------------- */

describe('choosing event options', () => {
  it('rejects hidden and unaffordable options, then records a valid choice', () => {
    const spring = eventDef('whispering_spring');
    const run = eventRun(5, 6, spring.id);
    run.party[0].hp = 10;

    const hidden = chooseEventOption(run, 'water_listen');
    expect(hidden.run).toBe(run);
    expect(hidden.run.eventVisit?.resolved).toBe(false);

    const chosen = chooseEventOption(run, 'drink');
    expect(chosen.run.phase).toBe('event');
    expect(chosen.run.eventVisit).toMatchObject({
      eventId: spring.id,
      resolved: true,
      chosenOptionId: 'drink',
      resultText: optionOf(spring.id, 'drink').resultText,
    });
    expect(chosen.run.eventChoices[spring.id]).toBe('drink');
    expect(chosen.run.party[0].hp).toBeGreaterThan(10);

    // A resolved event cannot be resolved again.
    const again = chooseEventOption(chosen.run, 'ask_gift');
    expect(again.run).toBe(chosen.run);

    const left = leaveEvent(chosen.run);
    expect(left.run.phase).toBe('map');
    expect(left.run.eventVisit).toBeNull();
    expect(left.run.path).toContain(run.currentNodeId as string);
    expect(left.run.eventChoices[spring.id]).toBe('drink');

    // Gold-only lock: late_scroll is visible on floor 7 but needs 40 gold.
    const merchant = eventDef('wandering_merchant');
    const poor = eventRun(5, 11, merchant.id);
    poor.gold = 39;
    expect(visibleOptionIds(poor, merchant)).toContain('late_scroll');
    const blocked = chooseEventOption(poor, 'late_scroll');
    expect(blocked.run).toBe(poor);
    expect(blocked.run.gold).toBe(39);
    expect(blocked.run.eventVisit?.resolved).toBe(false);
  });

  it('unlocks a later event option after recording an earlier choice', () => {
    // Make the earlier choice on the satchel.
    const satchel = eventDef('lost_satchel');
    const satchelRun = eventRun(5, 6, satchel.id);
    const afterSatchel = chooseEventOption(satchelRun, 'leave_it').run;
    expect(afterSatchel.eventChoices.lost_satchel).toBe('leave_it');

    // Carry that choice into a Mossy Shrine visit.
    const shrine = eventDef('mossy_shrine');
    const shrineRun = eventRun(5, 6, shrine.id);
    shrineRun.eventChoices = { ...afterSatchel.eventChoices };
    expect(visibleOptionIds(shrineRun, shrine)).toContain('spared_bramble');
    expect(getEventOptionAvailable(shrineRun, optionOf(shrine.id, 'spared_bramble'))).toBe(true);

    const chosen = chooseEventOption(shrineRun, 'spared_bramble');
    expect(chosen.run.eventVisit).toMatchObject({ chosenOptionId: 'spared_bramble', resolved: true });
    expect(chosen.run.eventChoices.mossy_shrine).toBe('spared_bramble');
  });
});

/* --------------------------- Card upgrades ------------------------- */

describe('event card upgrade effects', () => {
  it('upgrades exactly one signature card of the encounter species, deterministically', () => {
    const def = eventDef('encounter_cindercub');
    const option = optionOf(def.id, 'roar_together');
    const base = withSignatureCards(withSpecies(eventRun(5, 6, def.id), 'cindercub', 'reserve'), 'cindercub');
    const beforeGold = base.gold;

    const first = chooseEventOption(base, option.id).run;
    const upgraded = first.deck.filter((card) => card.upgraded);
    expect(upgraded).toHaveLength(1);
    expect(isSignatureCardOf(upgraded[0], 'cindercub')).toBe(true);
    expect(first.gold).toBe(beforeGold);
    expect(first.goldEarned).toBe(base.goldEarned);
    expect(first.eventVisit).toMatchObject({ chosenOptionId: 'roar_together', resolved: true });
    expect(first.eventVisit?.resultText).toBe(option.resultText);

    // The same seed and setup upgrades the same card.
    const baseAgain = withSignatureCards(withSpecies(eventRun(5, 6, def.id), 'cindercub', 'reserve'), 'cindercub');
    const second = chooseEventOption(baseAgain, option.id).run;
    expect(second.deck.filter((card) => card.upgraded).map((card) => card.uid)).toEqual(
      upgraded.map((card) => card.uid),
    );
  });

  it('grants fallback gold when every signature card of the species is already upgraded', () => {
    const def = eventDef('encounter_cindercub');
    const option = optionOf(def.id, 'roar_together');
    const run = withSignatureCards(withSpecies(eventRun(5, 6, def.id), 'cindercub', 'reserve'), 'cindercub', true);
    const beforeGold = run.gold;
    const beforeEarned = run.goldEarned;
    const upgradedBefore = run.deck.filter((card) => card.upgraded).length;

    const result = chooseEventOption(run, option.id).run;
    const fallback = option.effects.upgradeCards?.fallbackGold ?? 0;
    expect(fallback).toBeGreaterThan(0);
    expect(result.gold).toBe(beforeGold + fallback);
    expect(result.goldEarned).toBe(beforeEarned + fallback);
    expect(result.deck.filter((card) => card.upgraded)).toHaveLength(upgradedBefore);
    expect(result.deck.filter((card) => card.upgraded).every((card) => isSignatureCardOf(card, 'cindercub'))).toBe(true);
    expect(result.eventVisit?.resultText).toBe(option.resultText);
  });

  it('upgrades only cards of the requested element, then falls back to gold', () => {
    const def = eventDef('ember_campfire');
    const option = optionOf(def.id, 'fire_training');
    const fallback = option.effects.upgradeCards?.fallbackGold ?? 0;
    expect(option.effects.upgradeCards?.element).toBe('fire');
    expect(fallback).toBeGreaterThan(0);

    // Emberkit brings Fire cards; add one Water card to prove the filter is respected.
    const base = eventRun(5, 6, def.id);
    base.deck.push({ uid: 'test-water-card', cardId: 'bubble_bop', upgraded: false });
    expect(getVisibleEventOptions(base, def).map((item) => item.id)).toContain('fire_training');
    expect(getEventOptionAvailable(base, option)).toBe(true);

    const beforeGold = base.gold;
    const upgradedRun = chooseEventOption(base, option.id).run;
    const upgradedNow = upgradedRun.deck.filter((card) => card.upgraded);
    expect(upgradedNow).toHaveLength(1);
    expect(CARDS[upgradedNow[0].cardId]?.element).toBe('fire');
    expect(upgradedRun.deck.find((card) => card.uid === 'test-water-card')?.upgraded).toBe(false);
    expect(upgradedRun.gold).toBe(beforeGold);

    // With every Fire card already upgraded, the option pays fallback gold instead.
    const allFireUpgraded = structuredClone(base);
    for (const card of allFireUpgraded.deck) {
      if (CARDS[card.cardId]?.element === 'fire') card.upgraded = true;
    }
    const upgradedCountBefore = allFireUpgraded.deck.filter((card) => card.upgraded).length;
    const fallbackRun = chooseEventOption(allFireUpgraded, option.id).run;
    expect(fallbackRun.gold).toBe(beforeGold + fallback);
    expect(fallbackRun.goldEarned).toBe(allFireUpgraded.goldEarned + fallback);
    expect(fallbackRun.deck.filter((card) => card.upgraded)).toHaveLength(upgradedCountBefore);
    expect(fallbackRun.deck.find((card) => card.uid === 'test-water-card')?.upgraded).toBe(false);
  });
});

/* --------------------- Species encounter selection ----------------- */

describe('species encounter selection', () => {
  const standardIds = EVENTS.filter((event) => !event.speciesId).map((event) => event.id);

  it('picks an eligible owned species encounter before standard events (party or reserve)', () => {
    const early = readyForEventNode(5, 6);
    const earlyRun = withSpecies(early.run, 'cindercub', 'reserve');
    const enteredEarly = selectNode(earlyRun, early.node.id).run;
    expect(enteredEarly.phase).toBe('event');
    expect(enteredEarly.currentNodeId).toBe(early.node.id);
    expect(enteredEarly.eventVisit?.eventId).toBe('encounter_cindercub');
    expect(enteredEarly.seenEventIds).toContain('encounter_cindercub');

    const late = readyForEventNode(5, 11);
    const lateRun = withSpecies(late.run, 'pyrelash', 'party');
    const enteredLate = selectNode(lateRun, late.node.id).run;
    expect(enteredLate.phase).toBe('event');
    expect(enteredLate.eventVisit?.eventId).toBe('encounter_pyrelash');
    expect(enteredLate.seenEventIds).toContain('encounter_pyrelash');
  });

  it('does not offer a species encounter when the species is not owned', () => {
    const { run, node } = readyForEventNode(5, 6);
    const entered = selectNode(run, node.id).run;
    expect(entered.phase).toBe('event');
    const chosen = eventDef(entered.eventVisit?.eventId ?? '');
    expect(chosen.speciesId).toBeUndefined();
    expect(entered.seenEventIds.every((id) => standardIds.includes(id))).toBe(true);
  });

  it('respects the home floor window on both ends', () => {
    // Cindercub's early encounter ends at floor 6; on floor 7 it is not eligible.
    const aboveWindow = readyForEventNode(5, 11);
    const cindercubOwned = withSpecies(aboveWindow.run, 'cindercub', 'reserve');
    const enteredAbove = selectNode(cindercubOwned, aboveWindow.node.id).run;
    expect(enteredAbove.phase).toBe('event');
    expect(enteredAbove.eventVisit?.eventId).not.toBe('encounter_cindercub');
    expect(eventDef(enteredAbove.eventVisit?.eventId ?? '').speciesId).toBeUndefined();

    // Pyrelash's late encounter starts at floor 6; on floor 3 it is not eligible.
    const belowWindow = readyForEventNode(1, 3);
    const pyrelashOwned = withSpecies(belowWindow.run, 'pyrelash', 'reserve');
    const enteredBelow = selectNode(pyrelashOwned, belowWindow.node.id).run;
    expect(enteredBelow.phase).toBe('event');
    expect(enteredBelow.eventVisit?.eventId).not.toBe('encounter_pyrelash');
    expect(eventDef(enteredBelow.eventVisit?.eventId ?? '').speciesId).toBeUndefined();
  });

  it('does not repeat an already seen species encounter', () => {
    const { run, node } = readyForEventNode(5, 6);
    const seenRun = withSpecies(run, 'cindercub', 'reserve');
    seenRun.seenEventIds = ['encounter_cindercub'];
    const entered = selectNode(seenRun, node.id).run;
    expect(entered.phase).toBe('event');
    expect(entered.eventVisit?.eventId).not.toBe('encounter_cindercub');
    expect(eventDef(entered.eventVisit?.eventId ?? '').speciesId).toBeUndefined();
  });

  it('prefers unseen standard events, then repeats a standard event', () => {
    const { run, node } = readyForEventNode(5, 6);
    const unseenOnlyWhispering = structuredClone(run);
    unseenOnlyWhispering.seenEventIds = standardIds.filter((id) => id !== 'whispering_spring');
    const entered = selectNode(unseenOnlyWhispering, node.id).run;
    expect(entered.phase).toBe('event');
    expect(entered.eventVisit?.eventId).toBe('whispering_spring');

    const allSeen = structuredClone(run);
    allSeen.seenEventIds = [...standardIds];
    const repeat = selectNode(allSeen, node.id).run;
    expect(repeat.phase).toBe('event');
    expect(standardIds).toContain(repeat.eventVisit?.eventId);
  });
});
