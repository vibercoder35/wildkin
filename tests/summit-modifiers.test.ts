import { describe, expect, it } from 'vitest';
import {
  ACT_ROWS,
  MAX_SUMMIT_LEG,
  type NodeType,
  type RunState,
  type SummitModifierId,
} from '../src/game/types';
import {
  generateMap,
  generateRowTypes,
  generateSummitMap,
  getAvailableNodes,
  summitMapSeed,
} from '../src/game/map';
import {
  SUMMIT_MODIFIERS,
  getRunSummitModifier,
  getSummitModifierDef,
  getSummitModifierForLeg,
} from '../src/game/summitModifiers';
import {
  continueFromVictory,
  chooseSummitBoonAction,
  continueSummit,
  createRun,
  getRestHealPercent,
  getShopRelicPrice,
  getSummitStopChoices,
  leaveSummitStop,
  playCardAction,
  resolveSummitStopAction,
  selectNode,
} from '../src/game/run';
import { getSummitBoonChoices, getSummitCacheBoonChoices } from '../src/game/summit';
import { getNodePreview } from '../src/game/nodePreview';
import { migrateRun } from '../src/game/save';

function summitRun(modifierId: SummitModifierId, seed = 4242, leg = 1): RunState {
  const run = structuredClone(createBaseRun(seed));
  run.summitLeg = leg;
  run.summitModifierId = modifierId;
  run.map = generateSummitMap(summitMapSeed(seed, leg));
  run.path = [];
  run.currentNodeId = null;
  run.phase = 'map';
  run.battle = null;
  run.reward = null;
  run.shop = null;
  run.eventVisit = null;
  run.landmarkVisit = null;
  run.summitStop = null;
  run.summitBoons = [];
  run.pendingSummitBoon = false;
  return run;
}

function createBaseRun(seed = 4242): RunState {
  return createRun('emberkit', { seed });
}

function enterWild(run: RunState): RunState {
  const entered = selectNode(run, 'n-0-0').run;
  expect(entered.phase).toBe('battle');
  expect(entered.battle).toBeTruthy();
  return entered;
}

function winWildBattle(run: RunState): RunState {
  const entered = structuredClone(enterWild(run));
  const battle = entered.battle!;
  for (const enemy of battle.enemies) enemy.hp = 0;
  battle.enemies[0].hp = 1;
  battle.energy = 3;
  battle.hand = [{ uid: 'test-lethal', cardId: 'ember_pounce', upgraded: false }];
  const won = playCardAction(entered, 0).run;
  expect(won.phase).toBe('victory');
  return continueFromVictory(won).run;
}

function routeFromStartTo(map: RunState['map'], targetId: string): string[] | null {
  const queue: string[] = map.rows[0].map((node) => node.id);
  const parent = new Map<string, string | null>(queue.map((id) => [id, null]));
  for (let head = 0; head < queue.length; head += 1) {
    const id = queue[head];
    if (id === targetId) {
      const path: string[] = [];
      let cursor: string | null = id;
      while (cursor !== null) {
        path.push(cursor);
        cursor = parent.get(cursor) ?? null;
      }
      return path.reverse();
    }
    for (const nextId of map.nodes[id].next) {
      if (parent.has(nextId)) continue;
      parent.set(nextId, id);
      queue.push(nextId);
    }
  }
  return null;
}

function cacheRun(seed = 4242, leg = 1): { run: RunState; cacheId: string } {
  const run = structuredClone(createBaseRun(seed));
  run.summitLeg = leg;
  run.summitModifierId = getSummitModifierForLeg(seed, leg)?.id;
  run.map = generateSummitMap(summitMapSeed(seed, leg));
  const cacheNode = Object.values(run.map.nodes).find((node) => node.type === 'cache');
  if (!cacheNode) throw new Error('Summit map has no cache');
  const route = routeFromStartTo(run.map, cacheNode.id);
  if (!route || route.length < 2) throw new Error('Cache must be reachable');
  run.path = route.slice(0, -1);
  run.currentNodeId = null;
  run.phase = 'map';
  run.battle = null;
  run.reward = null;
  run.shop = null;
  run.eventVisit = null;
  run.landmarkVisit = null;
  run.summitStop = null;
  run.summitBoons = [];
  run.pendingSummitBoon = false;
  return { run, cacheId: cacheNode.id };
}

describe('Summit leg modifiers', () => {
  it('picks a deterministic, varied modifier for each seed and leg', () => {
    expect(SUMMIT_MODIFIERS.length).toBeGreaterThanOrEqual(5);
    expect(new Set(SUMMIT_MODIFIERS.map((mod) => mod.id)).size).toBe(SUMMIT_MODIFIERS.length);
    expect(getSummitModifierForLeg(4242, 0)).toBeNull();

    const legs = Array.from({ length: SUMMIT_MODIFIERS.length }, (_, index) => getSummitModifierForLeg(4242, index + 1));
    expect(new Set(legs.map((mod) => mod?.id)).size).toBe(SUMMIT_MODIFIERS.length);
    expect(getSummitModifierForLeg(4242, 1)).toEqual(getSummitModifierForLeg(4242, 1));
    expect(getSummitModifierForLeg(4242, 2)?.id).not.toBe(getSummitModifierForLeg(4242, 1)?.id);
    const firstLegAcrossSeeds = new Set([1, 2, 3, 4, 5, 6].map((seed) => getSummitModifierForLeg(seed, 1)?.id));
    expect(firstLegAcrossSeeds.size).toBeGreaterThan(1);
    for (const mod of legs) {
      expect(mod).not.toBeNull();
      expect(getSummitModifierDef(mod!.id)).toEqual(mod);
      expect(mod!.description.length).toBeGreaterThan(10);
    }
  });

  it('falls back to the seeded modifier when an older Summit run has no stored id', () => {
    const run = summitRun('ashen_sky');
    delete run.summitModifierId;
    expect(getRunSummitModifier(run)?.id).toBe(getSummitModifierForLeg(run.seed, 1)?.id);
    expect(getRunSummitModifier({ ...run, summitLeg: 0 })).toBeNull();
  });

  it('applies battle-start modifiers through real battles, with a battle-log line', () => {
    // Ashen Sky: every enemy starts with 2 Burn.
    const ashen = enterWild(summitRun('ashen_sky'));
    expect(ashen.battle!.enemies.every((enemy) => enemy.burn >= 2)).toBe(true);
    expect(ashen.battle!.log?.some((line) => line.text.includes('Summit twist — Ashen Sky'))).toBe(true);

    // Predator Wind: enemies start with +1 Strength.
    const predators = enterWild(summitRun('predator_wind'));
    expect(predators.battle!.enemies.every((enemy) => enemy.strength >= 1)).toBe(true);

    // Open Sky: active wildkin starts with 8 Block.
    const open = enterWild(summitRun('open_sky'));
    expect(open.battle!.partyStatus[open.battle!.activeUid].block).toBe(8);

    // Moonlit Road: draw 1 extra card on turn 1 (5 base + 1).
    const moonlit = enterWild(summitRun('moonlit_road'));
    expect(moonlit.battle!.hand).toHaveLength(6);
    const plain = enterWild(summitRun('ashen_sky'));
    expect(plain.battle!.hand).toHaveLength(5);
  });

  it('applies gold, extra card choice and enemy HP modifiers through rewards and enemies', () => {
    // Compare Summit legs at the same floor scaling: Ashen Sky does not change HP or gold.
    const plainSummit = enterWild(summitRun('ashen_sky'));
    const gildedRun = enterWild(summitRun('gilded_trail'));
    const plainEnemy = plainSummit.battle!.enemies[0];
    const gildedEnemy = gildedRun.battle!.enemies[0];
    expect(gildedEnemy.maxHp).toBeGreaterThan(plainEnemy.maxHp);
    expect(gildedEnemy.maxHp).toBeLessThanOrEqual(Math.ceil(plainEnemy.maxHp * 1.15) + 1);

    const plainReward = winWildBattle(summitRun('ashen_sky')).reward!;
    const gildedReward = winWildBattle(summitRun('gilded_trail')).reward!;
    expect(plainReward.cardChoices).toHaveLength(3);
    expect(gildedReward.gold).toBeGreaterThan(plainReward.gold);
    expect(gildedReward.gold).toBe(Math.round(plainReward.gold * 1.35));

    const predatorReward = winWildBattle(summitRun('predator_wind')).reward!;
    expect(predatorReward.cardChoices).toHaveLength(4);
  });

  it('applies rest and shop price modifiers to real preview helpers', () => {
    const base = createBaseRun();
    const quiet = summitRun('quiet_hearth');
    expect(getRestHealPercent(base)).toBeCloseTo(0.3, 5);
    expect(getRestHealPercent(quiet)).toBeCloseTo(0.225, 5);
    expect(getShopRelicPrice(quiet, 'quickroot_knot')).toBe(Math.round(getShopRelicPrice(base, 'quickroot_knot') * 0.8));
    expect(getShopRelicPrice(quiet, 'quickroot_knot')).toBeLessThan(getShopRelicPrice(base, 'quickroot_knot'));
  });
});

describe('Summit-only Warden’s Cache stop', () => {
  it('appears on Summit maps only, once, in a reachable middle row, without changing base maps', () => {
    for (const seed of [1, 77, 4242]) {
      const baseMap = generateMap(seed);
      expect(Object.values(baseMap.nodes).some((node) => node.type === 'cache')).toBe(false);
      const types = baseMap.rows.slice(0, ACT_ROWS).map((row) => row.map((node) => node.type));
      expect(types).toEqual(generateRowTypes(seed));

      const summitMap = generateSummitMap(summitMapSeed(seed, 1));
      const caches = Object.values(summitMap.nodes).filter((node) => node.type === 'cache');
      expect(caches).toHaveLength(1);
      const cache = caches[0];
      expect(cache.type).toBe('cache');
      expect(cache.row).toBeGreaterThanOrEqual(1);
      expect(cache.row).toBeLessThanOrEqual(ACT_ROWS - 2);
      expect(routeFromStartTo(summitMap, cache.id)).not.toBeNull();
    }
    expect(generateSummitMap(summitMapSeed(4242, 1))).toEqual(generateSummitMap(summitMapSeed(4242, 1)));
  });

  it('selects the cache, offers three deterministic boons, applies one, and returns to the map', () => {
    const { run, cacheId } = cacheRun();
    expect(getAvailableNodes(run).some((node) => node.id === cacheId)).toBe(true);
    const cachePreview = getNodePreview(run, run.map.nodes[cacheId]);
    expect(cachePreview.heading).toContain('Cache');
    expect(cachePreview.summary.length).toBeGreaterThan(10);
    expect(cachePreview.rewards.join(' ')).toContain('Summit boons');

    const entered = selectNode(run, cacheId).run;
    expect(entered.phase).toBe('summit_stop');
    expect(entered.currentNodeId).toBe(cacheId);
    expect(entered.summitStop).toMatchObject({ nodeId: cacheId, resolved: false });
    expect(getAvailableNodes(entered)).toEqual([]);

    const choices = getSummitStopChoices(entered);
    const expectedChoices = getSummitCacheBoonChoices(entered);
    expect(choices).toHaveLength(3);
    expect(new Set(choices.map((boon) => boon.id)).size).toBe(3);
    expect(choices.map((boon) => boon.id)).toEqual(expectedChoices.map((boon) => boon.id));
    const boon = choices[0];

    // Invalid picks and leaving before picking are rejected.
    expect(resolveSummitStopAction(entered, 'not-a-boon').run).toBe(entered);
    expect(leaveSummitStop(entered).run).toBe(entered);

    const prepared = structuredClone(entered);
    prepared.party[0].hp = 1; // make sure healing or max HP boons visibly change the run
    const picked = resolveSummitStopAction(prepared, boon.id).run;
    expect(picked).not.toBe(prepared);
    expect(picked.phase).toBe('summit_stop');
    expect(picked.summitStop).toMatchObject({ nodeId: cacheId, resolved: true, chosenBoonId: boon.id });
    expect(picked.summitStop?.resultText).toContain(boon.name);
    expect(getSummitStopChoices(picked)).toEqual([]);
    const changed = JSON.stringify({ ...picked, summitStop: null }) !== JSON.stringify({ ...prepared, summitStop: null });
    expect(changed).toBe(true);

    // A resolved cache cannot be picked again.
    expect(resolveSummitStopAction(picked, choices[1].id).run).toBe(picked);

    const left = leaveSummitStop(picked).run;
    expect(left.phase).toBe('map');
    expect(left.currentNodeId).toBeNull();
    expect(left.summitStop).toBeNull();
    expect(left.path[left.path.length - 1]).toBe(cacheId);
    expect(getSummitStopChoices(left)).toEqual([]);
  });

  it('persists the modifier and cache state, and fills a derived modifier on legacy Summit saves', () => {
    const { run, cacheId } = cacheRun();
    const entered = selectNode(run, cacheId).run;
    const boon = getSummitStopChoices(entered)[0];
    const picked = resolveSummitStopAction(entered, boon.id).run;

    const migrated = migrateRun(JSON.parse(JSON.stringify(picked)));
    expect(migrated).not.toBeNull();
    expect(migrated?.summitLeg).toBe(1);
    expect(migrated?.summitModifierId).toBe(picked.summitModifierId);
    expect(migrated?.summitStop).toEqual(picked.summitStop);
    expect(migrated?.phase).toBe('summit_stop');

    // Legacy Summit save without the new optional fields gets the deterministic twist.
    const legacy = structuredClone(run);
    delete legacy.summitModifierId;
    delete legacy.summitStop;
    const legacyMigrated = migrateRun(JSON.parse(JSON.stringify(legacy)));
    expect(legacyMigrated).not.toBeNull();
    expect(legacyMigrated?.summitModifierId).toBe(getSummitModifierForLeg(run.seed, 1)?.id);
    expect(legacyMigrated?.summitStop).toBeNull();

    // Damaged modifier ids are dropped and replaced from the seed and leg.
    const bad = structuredClone(legacy) as unknown as Record<string, unknown>;
    (bad as { summitModifierId?: unknown }).summitModifierId = 'bogus';
    const badMigrated = migrateRun(bad);
    expect(badMigrated).not.toBeNull();
    expect(badMigrated?.summitModifierId).toBe(getSummitModifierForLeg(run.seed, 1)?.id);

    // A base Spire run never gains a modifier or cache.
    const base = createBaseRun();
    expect(getRunSummitModifier(base)).toBeNull();
    expect(Object.values(base.map.nodes).some((node) => node.type === 'cache')).toBe(false);
  });

  it('rolls a new modifier and a fresh cache on every Summit leg from continueSummit', () => {
    const wonBase = createBaseRun(4242);
    wonBase.phase = 'won';
    wonBase.pendingSummitBoon = false;
    wonBase.endedAt = 1_700_000_000_000;
    const leg1 = continueSummit(wonBase).run;
    expect(leg1.summitLeg).toBe(1);
    expect(leg1.summitModifierId).toBe(getSummitModifierForLeg(4242, 1)?.id);
    expect(leg1.summitStop).toBeNull();
    expect(Object.values(leg1.map.nodes).filter((node) => node.type === 'cache')).toHaveLength(1);
    expect(leg1).not.toBe(wonBase);

    const leg1Won = structuredClone(leg1);
    leg1Won.phase = 'won';
    leg1Won.pendingSummitBoon = false;
    const leg2 = continueSummit(leg1Won).run;
    expect(leg2.summitLeg).toBe(2);
    expect(leg2.summitModifierId).toBe(getSummitModifierForLeg(4242, 2)?.id);
    expect(leg2.summitModifierId).not.toBe(leg1.summitModifierId);
    expect(Object.values(leg2.map.nodes).filter((node) => node.type === 'cache')).toHaveLength(1);
    expect(leg2.map).not.toEqual(leg1.map);
    expect(MAX_SUMMIT_LEG).toBeGreaterThanOrEqual(2);

    // Existing post-leg Summit boon picks still work and use the shared boon effects.
    const pending = structuredClone(leg1);
    pending.phase = 'won';
    pending.pendingSummitBoon = true;
    pending.path = ['n-0-0'];
    const boon = getSummitBoonChoices(pending)[0];
    const chosen = chooseSummitBoonAction(pending, boon.id).run;
    expect(chosen.pendingSummitBoon).toBe(false);
    expect(chosen.summitBoons).toContain(boon.id);
    expect(chosen).not.toBe(pending);
    expect(getSummitCacheBoonChoices(pending)).toHaveLength(3);
  });
});

// Keep the NodeType import exercised so new Summit stop types are covered by typecheck.
const _summitStopTypes: NodeType[] = ['cache'];
void _summitStopTypes;
