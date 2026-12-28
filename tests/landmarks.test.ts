import { describe, expect, it } from 'vitest';
import { CARDS } from '../src/data/cards';
import { MONSTERS } from '../src/data/monsters';
import {
  createLandmarkVisit,
  getLandmarkChoices,
  resolveLandmarkOption,
} from '../src/game/landmarks';
import { generateMap } from '../src/game/map';
import type { LandmarkKind, LandmarkVisit, RunState } from '../src/game/types';
import { SAVE_VERSION } from '../src/game/types';

function makeRun(overrides: Partial<RunState> = {}): RunState {
  const map = generateMap(7);
  const run: RunState = {
    version: SAVE_VERSION,
    id: 'landmark-test',
    seed: 7,
    oath: 0,
    isDaily: false,
    challengeId: null,
    summitLeg: 0,
    eventChoices: {},
    rngState: 123456789,
    seenSpecies: [],
    caughtSpecies: [],
    seenCards: [],
    bondLevels: {},
    starterId: 'emberkit',
    party: [{ uid: 'm1', speciesId: 'emberkit', hp: 40, maxHp: 56 }],
    reserve: [],
    deck: [
      { uid: 'c1', cardId: 'ember_pounce', upgraded: false },
      { uid: 'c2', cardId: 'blaze_rush', upgraded: false },
    ],
    relics: [],
    gold: 40,
    map,
    path: [],
    currentNodeId: map.rows[1][0].id,
    phase: 'landmark',
    battle: null,
    reward: null,
    shop: null,
    eventVisit: null,
    landmarkVisit: null,
    shops: {},
    seenEventIds: [],
    totalCaught: 0,
    battlesWon: 0,
    goldEarned: 0,
    startedAt: 0,
    resultRecorded: false,
    nextUid: 20,
    ...overrides,
  };
  return run;
}

function openVisit(run: RunState, visit: LandmarkVisit): RunState {
  return { ...run, phase: 'landmark', landmarkVisit: visit };
}

function nestRun(options: string[], overrides: Partial<RunState> = {}): RunState {
  return openVisit(makeRun(overrides), {
    nodeId: 'n-4-0',
    kind: 'nest',
    resolved: false,
    wildkinOptions: options,
  });
}

function visitOf(kind: LandmarkKind, overrides: Partial<LandmarkVisit> = {}): LandmarkVisit {
  return { nodeId: 'n-4-0', kind, resolved: false, ...overrides };
}

describe('landmark visits', () => {
  it('creates a deterministic nest visit with three unique recruitable wildkin', () => {
    const a = makeRun();
    const b = makeRun();
    const visit = createLandmarkVisit(a, 'n-3-0', 'nest');
    const other = createLandmarkVisit(b, 'n-3-0', 'nest');

    expect(visit.nodeId).toBe('n-3-0');
    expect(visit.kind).toBe('nest');
    expect(visit.resolved).toBe(false);
    expect(visit.wildkinOptions).toHaveLength(3);
    expect(new Set(visit.wildkinOptions).size).toBe(3);
    for (const id of visit.wildkinOptions ?? []) {
      expect(MONSTERS[id]?.role).toBe('wild');
      expect(MONSTERS[id]?.recruitable).toBe(true);
    }
    // Same RNG state gives the same offer and advances RNG the same amount.
    expect(other.wildkinOptions).toEqual(visit.wildkinOptions);
    expect(b.rngState).toBe(a.rngState);
    expect(a.rngState).not.toBe(123456789);

    const sets = new Set<string>();
    for (let i = 0; i < 12; i += 1) {
      const run = makeRun({ rngState: 1000 + i });
      sets.add((createLandmarkVisit(run, 'n-3-0', 'nest').wildkinOptions ?? []).join(','));
    }
    expect(sets.size).toBeGreaterThan(1);
  });

  it('does not add species options for nest visits with no valid wildkin', () => {
    const run = makeRun();
    const visit = visitOf('nest', { wildkinOptions: ['emberkit', 'not_a_species'] });
    expect(getLandmarkChoices(run, visit).map((choice) => choice.id)).toEqual(['bond', 'gold']);
  });

  it('respects the One Note challenge in the nest pool', () => {
    const run = makeRun({ challengeId: 'mono_element', starterId: 'emberkit' });
    const visit = createLandmarkVisit(run, 'n-3-0', 'nest');
    expect((visit.wildkinOptions ?? []).length).toBeGreaterThan(0);
    for (const id of visit.wildkinOptions ?? []) {
      expect(MONSTERS[id]?.element).toBe('fire');
    }
  });

  it('creates non-nest visits without options and keeps other kinds simple', () => {
    const run = makeRun();
    expect(createLandmarkVisit(run, 'n-5-0', 'well')).toEqual({ nodeId: 'n-5-0', kind: 'well', resolved: false });
    expect(createLandmarkVisit(run, 'n-5-0', 'shrine')).toEqual({ nodeId: 'n-5-0', kind: 'shrine', resolved: false });
    expect(run.rngState).toBe(123456789);
  });
});

describe('landmark choices', () => {
  it('lists nest catches, bond and gold; no choices after it is resolved', () => {
    const run = nestRun(['cindercub', 'bubblefin', 'thistleback']);
    const choices = getLandmarkChoices(run, run.landmarkVisit!);
    expect(choices.map((choice) => choice.id)).toEqual([
      'catch:cindercub',
      'catch:bubblefin',
      'catch:thistleback',
      'bond',
      'gold',
    ]);
    expect(choices.every((choice) => choice.affordable)).toBe(true);
    expect(choices[0].label).toContain('Cindercub');
    expect(choices[0].hint).toContain('Fire');
    expect(getLandmarkChoices(run, { ...run.landmarkVisit!, resolved: true })).toEqual([]);
  });

  it('lists well options and locks the gold choice when the party is poor', () => {
    const rich = makeRun({ gold: 40 });
    const richChoices = getLandmarkChoices(rich, visitOf('well'));
    expect(richChoices.map((choice) => choice.id)).toEqual(['gold', 'blood', 'leave']);
    expect(richChoices[0]).toMatchObject({ requiresGold: 30, affordable: true });
    expect(richChoices[1].affordable).toBe(true);
    expect(richChoices[2].affordable).toBe(true);

    const poor = makeRun({ gold: 10 });
    const poorChoices = getLandmarkChoices(poor, visitOf('well'));
    expect(poorChoices[0]).toMatchObject({ requiresGold: 30, affordable: false });
    expect(poorChoices[2].affordable).toBe(true);
  });

  it('lists shrine duplicate and transform options', () => {
    const run = makeRun();
    const choices = getLandmarkChoices(run, visitOf('shrine'));
    expect(choices.map((choice) => choice.id)).toEqual(['duplicate', 'transform']);
    expect(choices.every((choice) => choice.affordable)).toBe(true);
  });
});

describe('Wildkin Nest resolution', () => {
  it('catches an offered wildkin, adds it to the party with signature cards, and emits bond', () => {
    const run = nestRun(['cindercub', 'bubblefin', 'thistleback'], { gold: 40 });
    const result = resolveLandmarkOption(run, 'catch:cindercub');
    expect(result.run).not.toBe(run);
    expect(result.run.phase).toBe('landmark');
    expect(result.run.landmarkVisit?.resolved).toBe(true);
    expect(result.run.landmarkVisit?.chosenOptionId).toBe('catch:cindercub');
    expect(result.run.landmarkVisit?.resultText).toContain('Cindercub');
    expect(result.run.landmarkVisit?.resultText).toContain('party');

    const caught = result.run.party.find((member) => member.speciesId === 'cindercub');
    expect(caught).toBeDefined();
    expect(caught?.maxHp).toBe(MONSTERS.cindercub.maxHp);
    expect(caught?.hp).toBe(Math.round(MONSTERS.cindercub.maxHp * 0.5));
    expect(result.run.deck).toHaveLength(6);
    for (const cardId of MONSTERS.cindercub.signatureCards) {
      expect(result.run.deck.filter((card) => card.cardId === cardId)).toHaveLength(1);
      expect(result.run.seenCards).toContain(cardId);
    }
    expect(result.run.nextUid).toBe(25);
    expect(result.run.seenSpecies).toContain('cindercub');
    expect(result.run.caughtSpecies).toContain('cindercub');
    expect(result.run.totalCaught).toBe(1);
    expect(result.events).toContainEqual({ type: 'bond', speciesId: 'cindercub', amount: 2, label: 'New recruit' });
  });

  it('sends a nest catch to reserve when the party is full and applies assist HP', () => {
    const run = nestRun(['sparkit', 'bubblefin', 'thistleback'], {
      party: [
        { uid: 'm1', speciesId: 'emberkit', hp: 56, maxHp: 56 },
        { uid: 'm2', speciesId: 'tidepaw', hp: 60, maxHp: 60 },
        { uid: 'm3', speciesId: 'mossling', hp: 62, maxHp: 62 },
      ],
      assists: { extraHp: true, softerEnemies: false },
    });
    const result = resolveLandmarkOption(run, 'catch:sparkit');
    expect(result.run.party).toHaveLength(3);
    expect(result.run.reserve).toHaveLength(1);
    const joined = result.run.reserve[0];
    expect(joined.speciesId).toBe('sparkit');
    expect(joined.maxHp).toBe(Math.round(MONSTERS.sparkit.maxHp * 1.25));
    expect(joined.hp).toBe(Math.round(joined.maxHp * 0.5));
    expect(result.run.landmarkVisit?.resultText).toContain('reserve');
  });

  it('upgrades signature cards from the nest when bond level 2 is active', () => {
    const run = nestRun(['cindercub', 'bubblefin', 'thistleback'], { bondLevels: { cindercub: 2 } });
    const result = resolveLandmarkOption(run, 'catch:cindercub');
    const signatures = result.run.deck.filter((card) => card.cardId.startsWith('cinder_claw') || MONSTERS.cindercub.signatureCards.includes(card.cardId));
    expect(signatures).toHaveLength(4);
    expect(signatures.every((card) => card.upgraded)).toBe(true);
  });

  it('takes a bond blessing for each distinct party species', () => {
    const run = nestRun(['cindercub', 'bubblefin', 'thistleback'], {
      party: [
        { uid: 'm1', speciesId: 'emberkit', hp: 40, maxHp: 56 },
        { uid: 'm2', speciesId: 'tidepaw', hp: 60, maxHp: 60 },
        { uid: 'm3', speciesId: 'emberkit', hp: 56, maxHp: 56 },
      ],
    });
    const result = resolveLandmarkOption(run, 'bond');
    expect(result.events).toEqual([
      { type: 'bond', speciesId: 'emberkit', amount: 2, label: 'Nest gift' },
      { type: 'bond', speciesId: 'tidepaw', amount: 2, label: 'Nest gift' },
    ]);
    expect(result.run.party).toHaveLength(3);
    expect(result.run.landmarkVisit?.resolved).toBe(true);
    expect(result.run.landmarkVisit?.resultText).toContain('+2 bond');
  });

  it('takes the nest gold stash', () => {
    const run = nestRun(['cindercub', 'bubblefin', 'thistleback'], { gold: 40, goldEarned: 5 });
    const result = resolveLandmarkOption(run, 'gold');
    expect(result.run.gold).toBe(72);
    expect(result.run.goldEarned).toBe(37);
    expect(result.run.landmarkVisit?.resolved).toBe(true);
    expect(result.run.landmarkVisit?.resultText).toContain('32 gold');
  });

  it('rejects a wildkin that is not in the nest offer', () => {
    const run = nestRun(['cindercub', 'bubblefin', 'thistleback']);
    expect(resolveLandmarkOption(run, 'catch:pyrelash')).toEqual({ run, events: [] });
    expect(resolveLandmarkOption(run, 'catch:pyrelash').run).toBe(run);
  });
});

describe('Star Well resolution', () => {
  it('trades 30 gold for +6 max HP and 6 HP on every party member', () => {
    const run = openVisit(
      makeRun({
        gold: 40,
        goldEarned: 0,
        party: [
          { uid: 'm1', speciesId: 'emberkit', hp: 40, maxHp: 56 },
          { uid: 'm2', speciesId: 'tidepaw', hp: 60, maxHp: 60 },
        ],
      }),
      visitOf('well'),
    );
    const result = resolveLandmarkOption(run, 'gold');
    expect(result.run.gold).toBe(10);
    expect(result.run.party[0]).toMatchObject({ hp: 46, maxHp: 62 });
    expect(result.run.party[1]).toMatchObject({ hp: 66, maxHp: 66 });
    expect(result.run.landmarkVisit).toMatchObject({
      resolved: true,
      chosenOptionId: 'gold',
    });
    expect(result.run.landmarkVisit?.resultText).toContain('+6 max HP');
  });

  it('locks the gold choice when the player cannot pay', () => {
    const run = openVisit(makeRun({ gold: 20 }), visitOf('well'));
    const goldChoice = getLandmarkChoices(run, run.landmarkVisit!).find((choice) => choice.id === 'gold');
    expect(goldChoice?.affordable).toBe(false);
    const result = resolveLandmarkOption(run, 'gold');
    expect(result.run).toBe(run);
    expect(result.events).toEqual([]);
  });

  it('trades 15% of the active wildkin max HP for +8 max HP and 8 HP for everyone', () => {
    const run = openVisit(
      makeRun({
        party: [
          { uid: 'm1', speciesId: 'emberkit', hp: 40, maxHp: 56 },
          { uid: 'm2', speciesId: 'tidepaw', hp: 60, maxHp: 60 },
        ],
      }),
      visitOf('well'),
    );
    const result = resolveLandmarkOption(run, 'blood');
    // 15% of 56 = 8.4 -> 8 HP lost (40 -> 32), then +8 max HP and +8 HP (-> 40/64).
    expect(result.run.party[0]).toMatchObject({ hp: 40, maxHp: 64 });
    expect(result.run.party[1]).toMatchObject({ hp: 68, maxHp: 68 });
    expect(result.run.gold).toBe(40);
    expect(result.run.landmarkVisit?.resultText).toContain('gives 8 HP');
  });

  it('stops the blood cost at 1 HP before applying the boon', () => {
    const run = openVisit(
      makeRun({ party: [{ uid: 'm1', speciesId: 'emberkit', hp: 2, maxHp: 56 }] }),
      visitOf('well'),
    );
    const result = resolveLandmarkOption(run, 'blood');
    // 2 HP loses only 1 HP (to 1), then gains +8 max HP and heals 8 (to 9/64).
    expect(result.run.party[0]).toMatchObject({ hp: 9, maxHp: 64 });
    expect(result.run.landmarkVisit?.resultText).toContain('gives 1 HP');
  });

  it('drinks and leaves for 10% party healing', () => {
    const run = openVisit(
      makeRun({
        party: [
          { uid: 'm1', speciesId: 'emberkit', hp: 20, maxHp: 50 },
          { uid: 'm2', speciesId: 'tidepaw', hp: 0, maxHp: 60 },
        ],
      }),
      visitOf('well'),
    );
    const result = resolveLandmarkOption(run, 'leave');
    expect(result.run.party[0]).toMatchObject({ hp: 25, maxHp: 50 });
    expect(result.run.party[1]).toMatchObject({ hp: 6, maxHp: 60 });
    expect(result.run.landmarkVisit?.resultText).toContain('10%');
  });
});

describe('Card Shrine resolution', () => {
  it('duplicates a chosen card with a new uid and preserves upgrade path', () => {
    const run = openVisit(
      makeRun({
        deck: [
          { uid: 'c1', cardId: 'ember_pounce', upgraded: true, upgradePath: 'b' },
          { uid: 'c2', cardId: 'blaze_rush', upgraded: false },
        ],
      }),
      visitOf('shrine'),
    );
    const result = resolveLandmarkOption(run, 'duplicate', 'c1');
    expect(result.run.deck).toHaveLength(3);
    const copy = result.run.deck[2];
    expect(copy).toMatchObject({ uid: 'c20', cardId: 'ember_pounce', upgraded: true, upgradePath: 'b' });
    expect(result.run.nextUid).toBe(21);
    expect(result.run.landmarkVisit).toMatchObject({
      resolved: true,
      chosenOptionId: 'duplicate',
      cardUid: 'c1',
    });
    expect(result.run.landmarkVisit?.resultText).toContain('Ember Pounce');
    expect(result.run.seenCards).toContain('ember_pounce');
  });

  it('transforms a card into a different card of the same rarity and keeps upgrades', () => {
    const base = openVisit(
      makeRun({
        deck: [
          { uid: 'c1', cardId: 'ember_pounce', upgraded: false },
          { uid: 'c2', cardId: 'blaze_rush', upgraded: true, upgradePath: 'b' },
        ],
      }),
      visitOf('shrine'),
    );
    const result = resolveLandmarkOption(base, 'transform', 'c2');
    const transformed = result.run.deck.find((card) => card.uid === 'c2');
    expect(transformed).toBeDefined();
    expect(transformed?.cardId).not.toBe('blaze_rush');
    expect(CARDS[transformed!.cardId]?.rarity).toBe(CARDS.blaze_rush.rarity);
    expect(transformed).toMatchObject({ uid: 'c2', upgraded: true, upgradePath: 'b' });
    expect(result.run.landmarkVisit?.rewardCardId).toBe(transformed?.cardId);
    expect(result.run.landmarkVisit?.chosenOptionId).toBe('transform');
    expect(result.run.landmarkVisit?.resultText).toContain('Blaze Rush');
    expect(result.run.landmarkVisit?.resultText).toContain(CARDS[transformed!.cardId].name);
    expect(result.run.seenCards).toContain(transformed!.cardId);

    // Same RNG state gives the same transformed card and next RNG state.
    const second = resolveLandmarkOption(base, 'transform', 'c2');
    expect(second.run.deck.find((card) => card.uid === 'c2')?.cardId).toBe(transformed?.cardId);
    expect(second.run.rngState).toBe(result.run.rngState);
    expect(result.run.rngState).not.toBe(base.rngState);
  });

  it('falls back to the reward pool when the card has no reward rarity matches', () => {
    const run = openVisit(
      makeRun({
        deck: [
          { uid: 'cap', cardId: 'capture_orb', upgraded: false },
          { uid: 'c2', cardId: 'blaze_rush', upgraded: false },
        ],
      }),
      visitOf('shrine'),
    );
    const result = resolveLandmarkOption(run, 'transform', 'cap');
    const transformed = result.run.deck.find((card) => card.uid === 'cap');
    expect(transformed?.cardId).not.toBe('capture_orb');
    expect(CARDS[transformed!.cardId]).toBeDefined();
    expect(result.run.landmarkVisit?.rewardCardId).toBe(transformed?.cardId);
  });

  it('requires an existing card for shrine options', () => {
    const run = openVisit(makeRun(), visitOf('shrine'));
    expect(resolveLandmarkOption(run, 'duplicate').run).toBe(run);
    expect(resolveLandmarkOption(run, 'duplicate', 'missing').run).toBe(run);
    expect(resolveLandmarkOption(run, 'transform').run).toBe(run);
    expect(resolveLandmarkOption(run, 'transform', 'missing').run).toBe(run);
  });
});

describe('landmark guards', () => {
  it('returns the same run for a wrong phase, resolved visit, or unknown option', () => {
    const nest = nestRun(['cindercub', 'bubblefin', 'thistleback']);
    const wrongPhase = { ...nest, phase: 'map' as const };
    expect(resolveLandmarkOption(wrongPhase, 'gold').run).toBe(wrongPhase);
    expect(resolveLandmarkOption(nest, 'not-a-choice').run).toBe(nest);

    const resolved = openVisit(makeRun(), { ...visitOf('well'), resolved: true, chosenOptionId: 'leave', resultText: 'Done.' });
    expect(resolveLandmarkOption(resolved, 'gold').run).toBe(resolved);

    const noVisit = makeRun({ landmarkVisit: null });
    expect(resolveLandmarkOption(noVisit, 'gold').run).toBe(noVisit);
  });
});
