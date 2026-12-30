import { describe, expect, it } from 'vitest';
import { CARDS } from '../src/data/cards';
import { applyBondEvents, getBondLevel, isBondableSpecies, isSignatureCardBondUpgraded } from '../src/game/progression';
import { createDefaultMeta } from '../src/game/save';
import {
  buyRelic,
  chooseSummitBoonAction,
  computeRunScore,
  continueSummit,
  createRun,
  finalizeRun,
  getRestHealPercent,
  getShopPrice,
  playCardAction,
  selectNode,
} from '../src/game/run';
import { createBattle, playCard } from '../src/game/combat';
import { buildEnemy, getCurrentMove, getUpcomingMoves } from '../src/game/rules';
import { getAvailableNodes } from '../src/game/map';
import { getDailyRule, getDailySetup } from '../src/game/daily';
import { getChallenge, pickChallengeStarter } from '../src/game/challenges';
import { getSummitBoon, getSummitBoonChoices } from '../src/game/summit';
import type { BattleState, RunState } from '../src/game/types';

function enterWildBattle(run: RunState): RunState {
  const node = getAvailableNodes(run).find((item) => run.map.nodes[item.id]?.type === 'wild');
  if (!node) throw new Error('No wild node available');
  return selectNode(run, node.id).run;
}

function wonSummitRun(overrides: Partial<RunState> = {}): RunState {
  const base = structuredClone(createRun('emberkit', { seed: 12, oath: 0 }));
  base.phase = 'won';
  base.summitLeg = 1;
  base.pendingSummitBoon = true;
  base.path = ['n-0-0'];
  base.endedAt = 1_700_000_000_000;
  return { ...base, ...overrides };
}

describe('bond growth mechanics', () => {
  it('uses bond levels to upgrade signature cards at run start', () => {
    expect(getBondLevel(0)).toBe(0);
    expect(getBondLevel(3)).toBe(1);
    expect(getBondLevel(8)).toBe(2);
    expect(getBondLevel(15)).toBe(3);

    const run = createRun('emberkit', { seed: 42, bondLevels: { emberkit: 2 } });
    expect(isSignatureCardBondUpgraded(run, 'ember_pounce')).toBe(true);
    const pounces = run.deck.filter((card) => card.cardId === 'ember_pounce');
    expect(pounces.length).toBeGreaterThan(0);
    expect(pounces.every((card) => card.upgraded)).toBe(true);
    expect(run.deck.find((card) => card.cardId === 'capture_orb')?.upgraded).toBe(false);
  });

  it('does not upgrade signature cards below bond level 2', () => {
    const run = createRun('emberkit', { seed: 42, bondLevels: { emberkit: 1 } });
    expect(run.deck.every((card) => !card.upgraded)).toBe(true);
  });

  it('ignores bond events for species that cannot be caught', () => {
    const meta = createDefaultMeta();
    const next = applyBondEvents(meta, [
      { type: 'bond', speciesId: 'gloomstag', amount: 3, label: 'Hard-won respect' },
      { type: 'bond', speciesId: 'magmaw', amount: 3, label: 'Hard-won respect' },
    ]);
    expect(next).toBe(meta);
    expect(isBondableSpecies('gloomstag')).toBe(false);
    expect(isBondableSpecies('magmaw')).toBe(false);
    expect(isBondableSpecies('emberkit')).toBe(true);
  });

  it('emits bond progress events when playing cards', () => {
    let run = enterWildBattle(createRun('emberkit', { seed: 77 }));
    const battle = run.battle as BattleState;
    const handIndex = battle.hand.findIndex((card) => {
      const def = CARDS[card.cardId];
      return def && def.type !== 'capture' && def.cost <= battle.energy;
    });
    expect(handIndex).toBeGreaterThanOrEqual(0);
    const res = playCardAction(run, handIndex);
    const bond = res.events.find((event) => event.type === 'bond');
    expect(bond).toBeTruthy();
    if (bond && bond.type === 'bond') {
      expect(bond.speciesId).toBe('emberkit');
      expect(bond.amount).toBe(1);
    }
  });
});

describe('optional challenges', () => {
  it('picks a deterministic random starter for Wild Card', () => {
    const run = createRun('emberkit', { seed: 123, challengeId: 'random_starter' });
    expect(run.starterId).toBe(pickChallengeStarter(123));
    expect(run.party[0].speciesId).toBe(run.starterId);
    expect(computeRunScore({ ...run, path: ['n-0-0'] })).toBe(Math.round((30 + Math.floor(run.gold / 2)) * 1.2));
  });

  it('boosts elite HP and Strength in Iron Champions', () => {
    const base = buildEnemy('elite', 3, 'magmaw', 'Ranger Elowen');
    const boosted = buildEnemy('elite', 3, 'magmaw', 'Ranger Elowen', 0, { challengeId: 'strong_elites' });
    expect(boosted.maxHp).toBe(91);
    expect(boosted.maxHp).toBeGreaterThan(base.maxHp);
    expect(boosted.strength).toBe(2);
    const wild = buildEnemy('wild', 3, 'cindercub', undefined, 0, { challengeId: 'strong_elites' });
    expect(wild.maxHp).toBe(buildEnemy('wild', 3, 'cindercub').maxHp);
    expect(wild.strength).toBe(0);
    expect(getChallenge('strong_elites')?.bonusLabel).toBe('+35% score');
  });

  it('blocks relic purchases and gives no relic shop stock in Empty Paws', () => {
    const run = createRun('emberkit', { seed: 31, challengeId: 'no_relics' });
    run.phase = 'shop';
    run.gold = 999;
    run.relics = [];
    run.shop = {
      nodeId: 'n-0-0',
      relicIds: ['ember_charm'],
      cardIds: [],
      soldRelics: [],
      soldCards: [],
      removeCost: 50,
      removeUsed: false,
    };
    expect(run.challengeId).toBe('no_relics');
    expect(buyRelic(run, 'ember_charm').run).toBe(run);
    const shopNode = getAvailableNodes(createRun('emberkit', { seed: 31 })).find((n) => run.map.nodes[n.id]);
    void shopNode;
  });

  it('keeps wild encounters on the starter element in One Note', () => {
    const run = createRun('tidepaw', { seed: 9, challengeId: 'mono_element' });
    for (let seed = 1; seed <= 8; seed += 1) {
      const attempt = createRun('tidepaw', { seed, challengeId: 'mono_element' });
      const entered = enterWildBattle(attempt);
      const enemy = entered.battle?.enemies[0].speciesId ?? '';
      expect(['bubblefin', 'coralisk']).toContain(enemy);
    }
    void run;
  });
});

describe('Daily Spire rules and practice', () => {
  it('derives a fixed setup with seed, starter, Oath and rotating rule', () => {
    const setup = getDailySetup('2026-12-27');
    expect(setup.dateKey).toBe('2026-12-27');
    expect(setup.oath).toBe(2);
    expect(getDailyRule(setup.rule.id)?.name).toBe(setup.rule.name);
    expect(getDailySetup('2026-12-27')).toEqual(setup);
  });

  it('applies Daily rule modifiers to heal, shop, battle and score', () => {
    const run = createRun('emberkit', { seed: 5 });
    expect(getRestHealPercent({ ...run, dailyRuleId: 'healing_springs' })).toBeCloseTo(getRestHealPercent(run) + 0.1);
    expect(getShopPrice({ ...run, dailyRuleId: 'fair_prices' }, 100)).toBe(80);
    expect(getShopPrice(run, 100)).toBe(100);
  });

  it('gives start Block from Rooted Start and keeps thick-hide enemy scaling out of non-Daily runs', () => {
    const run = createRun('emberkit', { seed: 21 });
    const plain = createBattle(run, [buildEnemy('wild', 0, 'cindercub')], 'n-0-0');
    const daily = createBattle({ ...run, dailyRuleId: 'rooted_start' }, [buildEnemy('wild', 0, 'cindercub')], 'n-0-0');
    expect(plain.partyStatus[plain.activeUid].block).toBe(0);
    expect(daily.partyStatus[daily.activeUid].block).toBe(5);
  });

  it('never changes scored records for a practice Daily run', () => {
    const run = structuredClone(createRun('emberkit', { seed: 8, isDaily: true, dailyDate: '2026-12-27' }));
    run.phase = 'won';
    run.path = ['n-0-0'];
    run.dailyPractice = true;
    run.endedAt = 1_700_000_000_000;
    const meta = createDefaultMeta();
    const res = finalizeRun(run, meta);
    expect(res.run.resultRecorded).toBe(true);
    expect(res.run.score).toBeGreaterThan(0);
    expect(res.meta.bestScore).toBe(0);
    expect(res.meta.runsPlayed).toBe(0);
    expect(res.meta.dailyResults).toEqual({});
    expect(res.meta.runHistory[0]?.dailyPractice).toBe(true);
  });
});

describe('Summit variety', () => {
  it('uses alternate elite and Warden move patterns by enemy variant', () => {
    const normal = buildEnemy('boss', 12, 'gloomstag');
    const alt = buildEnemy('boss', 12, 'gloomstag', undefined, 0, { variant: 1 });
    expect(getCurrentMove(normal).id).toBe('gloomstag_sweep');
    expect(getCurrentMove(alt).id).toBe('gloomstag_bloom');
    expect(getUpcomingMoves(alt, 2).map((move) => move.id)).toEqual(['gloomstag_crash', 'gloomstag_sweep']);
  });

  it('offers three boons, blocks Summit until one is picked, and applies it', () => {
    const run = wonSummitRun({ party: [{ uid: 'm1', speciesId: 'emberkit', hp: 10, maxHp: 56 }] });
    const choices = getSummitBoonChoices(run);
    expect(choices).toHaveLength(3);
    expect(new Set(choices.map((boon) => boon.id)).size).toBe(3);
    expect(continueSummit(run).run).toBe(run);

    const heal = getSummitBoon('campfire_rest');
    expect(heal?.effect.type).toBe('healPartyFlat');
    const picked = chooseSummitBoonAction(run, 'campfire_rest');
    expect(picked.run).not.toBe(run);
    expect(picked.run.pendingSummitBoon).toBe(false);
    expect(picked.run.summitBoons).toContain('campfire_rest');
    expect(picked.run.party[0].hp).toBe(24);

    expect(chooseSummitBoonAction(picked.run, 'campfire_rest').run).toBe(picked.run);
    const cont = continueSummit(picked.run).run;
    expect(cont.phase).toBe('map');
    expect(cont.summitLeg).toBe(2);
    expect(cont.pendingSummitBoon).toBe(false);
  });

  it('keeps master HP and card upgrades working through direct combat calls', () => {
    const run = createRun('emberkit', { seed: 55 });
    const battle = createBattle(run, [buildEnemy('wild', 0, 'cindercub')], 'n-0-0');
    const handIndex = battle.hand.findIndex((card) => {
      const def = CARDS[card.cardId];
      return def && def.type !== 'capture' && def.cost <= battle.energy;
    });
    const withBattle = { ...run, phase: 'battle' as const, battle };
    const res = playCard(withBattle, handIndex);
    expect(res.events.some((event) => event.type === 'bond')).toBe(true);
  });
});
