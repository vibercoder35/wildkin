import { describe, expect, it } from 'vitest';
import {
  BOSS_NODE_ID,
  generateMap,
  generateRowTypes,
  getAvailableNodes,
  getBossSpeciesForSeed,
  getNodeHint,
  getNodeLabel,
  getRoutePreview,
} from '../src/game/map';
import { BOSS_IDS, ELITE_IDS } from '../src/data/monsters';
import {
  GATEKEEPER_ROW,
  getGatekeeperName,
  getGatekeeperSpecies,
  getGatekeeperTrainerName,
} from '../src/game/gatekeeper';
import { getNodePreview } from '../src/game/nodePreview';
import { createRun, selectNode } from '../src/game/run';
import type { GameMap, MapNode, NodeType, RunState } from '../src/game/types';
import { ACT_ROWS } from '../src/game/types';

const SEEDS = [
  ...Array.from({ length: 120 }, (_, index) => index),
  424242,
  123456789,
  0xfffffffe,
  0xffffffff,
];

function canReachBoss(map: GameMap, startId: string): boolean {
  const queue: string[] = [startId];
  const seen = new Set<string>([startId]);
  while (queue.length > 0) {
    const id = queue.shift();
    if (!id) break;
    if (id === map.bossId) return true;
    for (const nextId of map.nodes[id]?.next ?? []) {
      if (!seen.has(nextId)) {
        seen.add(nextId);
        queue.push(nextId);
      }
    }
  }
  return false;
}

const LANDMARK_TYPES: NodeType[] = ['nest', 'well', 'shrine'];

function isLandmark(type: NodeType): boolean {
  return LANDMARK_TYPES.includes(type);
}

describe('Verdant Spire map generation', () => {
  it('keeps the base row mix, node counts, landmark rules, and pacing rules for every seed', () => {
    for (const seed of SEEDS) {
      const map = generateMap(seed);
      const rowTypes = generateRowTypes(seed);

      expect(map.rows).toHaveLength(ACT_ROWS + 1);
      expect(map.rows[ACT_ROWS]).toHaveLength(1);
      expect(rowTypes).toHaveLength(ACT_ROWS);

      // Floor 1 is all wild encounters; floor 7 is all gatekeepers; floor 12 is all rest sites.
      expect(rowTypes[0]).toEqual(['wild', 'wild', 'wild']);
      expect(GATEKEEPER_ROW).toBe(6);
      expect(rowTypes[GATEKEEPER_ROW]).toEqual(['gatekeeper', 'gatekeeper', 'gatekeeper']);
      expect(rowTypes[ACT_ROWS - 1]).toEqual(['rest', 'rest', 'rest']);

      // Boss row.
      const bossRow = map.rows[ACT_ROWS];
      expect(bossRow).toHaveLength(1);
      expect(bossRow[0].id).toBe(BOSS_NODE_ID);
      expect(bossRow[0].type).toBe('boss');
      expect(bossRow[0].row).toBe(ACT_ROWS);

      // Row types match generated nodes, with three nodes per node row.
      for (let row = 0; row < ACT_ROWS; row += 1) {
        expect(map.rows[row]).toHaveLength(3);
        expect(map.rows[row].map((node) => node.type)).toEqual(rowTypes[row]);
        for (const node of map.rows[row]) {
          expect(map.nodes[node.id]).toBeDefined();
          expect(node.col).toBeGreaterThanOrEqual(0);
          expect(node.col).toBeLessThan(3);
        }
      }

      // Totals across the 12 node rows: 36 nodes. Two landmarks replace two wild cells.
      const counts: Record<NodeType, number> = {
        wild: 0,
        elite: 0,
        event: 0,
        shop: 0,
        rest: 0,
        boss: 0,
        gatekeeper: 0,
        nest: 0,
        well: 0,
        shrine: 0,
      };
      for (let row = 0; row < ACT_ROWS; row += 1) {
        for (const node of map.rows[row]) counts[node.type] += 1;
      }
      expect(counts).toMatchObject({ wild: 15, elite: 4, event: 4, shop: 3, rest: 5, gatekeeper: 3, boss: 0 });
      const landmarkCounts = LANDMARK_TYPES.map((type) => counts[type]);
      expect(landmarkCounts.reduce((sum, value) => sum + value, 0)).toBe(2);
      for (const value of landmarkCounts) expect(value).toBeLessThanOrEqual(1);

      // Exactly two rare landmarks of different kinds, on different middle rows.
      const landmarkNodes = map.rows
        .slice(0, ACT_ROWS)
        .flat()
        .filter((node) => isLandmark(node.type));
      expect(landmarkNodes).toHaveLength(2);
      expect(new Set(landmarkNodes.map((node) => node.type)).size).toBe(2);
      expect(new Set(landmarkNodes.map((node) => node.row)).size).toBe(2);
      for (const node of landmarkNodes) {
        expect(node.row).toBeGreaterThanOrEqual(1);
        expect(node.row).toBeLessThanOrEqual(10);
        expect(node.row).not.toBe(GATEKEEPER_ROW);
      }

      // Exactly three shop rows, one shop each, never on adjacent rows.
      const shopRows = map.rows
        .slice(0, ACT_ROWS)
        .map((row, index) => ({ index, shops: row.filter((node) => node.type === 'shop').length }))
        .filter((entry) => entry.shops > 0)
        .map((entry) => entry.index);
      expect(shopRows).toHaveLength(3);
      for (const rowIndex of shopRows) {
        expect(map.rows[rowIndex].filter((node) => node.type === 'shop')).toHaveLength(1);
      }
      for (let i = 1; i < shopRows.length; i += 1) {
        expect(shopRows[i] - shopRows[i - 1]).toBeGreaterThan(1);
      }

      // Exactly one middle rest row. generateRowTypes places it between floors 4
      // and 10 (row indices 3–9), so it never touches the all-rest floor 12.
      const middleRestRows = map.rows
        .slice(0, ACT_ROWS - 1)
        .map((row, index) => (row.some((node) => node.type === 'rest') ? index : -1))
        .filter((index) => index >= 0);
      expect(middleRestRows).toHaveLength(1);
      expect(middleRestRows[0]).toBeGreaterThanOrEqual(3);
      expect(middleRestRows[0]).toBeLessThanOrEqual(9);
      expect(middleRestRows[0]).toBeLessThan(ACT_ROWS - 2);
    }
  });

  it('gives every seed landmarks while keeping labels and hints for each kind', () => {
    for (const seed of SEEDS) {
      const map = generateMap(seed);
      const landmarks = Object.values(map.nodes).filter((node) => isLandmark(node.type));
      expect(landmarks.length, `seed ${seed}: landmark count`).toBe(2);
      expect(new Set(landmarks.map((node) => node.type)).size, `seed ${seed}: landmark kinds`).toBe(2);
      expect(map.rows[0].every((node) => node.type === 'wild'), `seed ${seed}: floor 1`).toBe(true);
      expect(map.rows[ACT_ROWS - 1].every((node) => node.type === 'rest'), `seed ${seed}: floor 12`).toBe(true);
    }
    expect(getNodeLabel('nest')).toBe('Wildkin Nest');
    expect(getNodeLabel('well')).toBe('Star Well');
    expect(getNodeLabel('shrine')).toBe('Card Shrine');
    for (const type of LANDMARK_TYPES) {
      expect(getNodeHint(type).length).toBeGreaterThan(10);
    }
  });

  it('picks a Grove Warden from the seed and uses it for boss previews and battles', () => {
    const picks = new Set<string>();
    for (let seed = 0; seed < 60; seed += 1) {
      const map = generateMap(seed);
      expect(BOSS_IDS).toContain(map.bossSpeciesId);
      expect(map.bossSpeciesId).toBe(getBossSpeciesForSeed(seed));
      picks.add(map.bossSpeciesId!);
    }
    expect([...picks].sort()).toEqual([...BOSS_IDS].sort());

    const seed = [...Array(80).keys()].find((value) => getBossSpeciesForSeed(value) !== 'gloomstag') ?? 0;
    const run = createRun('emberkit', { seed });
    const bossNode = run.map.nodes[BOSS_NODE_ID];
    const preview = getNodePreview(run, bossNode);
    expect(preview.encounters.map((entry) => entry.speciesId)).toEqual([run.map.bossSpeciesId]);

    // Stand on the last rest row so the boss node is the only available next stop.
    const lastRest = run.map.rows[ACT_ROWS - 1][0];
    run.phase = 'map';
    run.currentNodeId = lastRest.id;
    run.path = [lastRest.id];
    const result = selectNode(run, BOSS_NODE_ID);
    expect(result.run.battle?.enemies[0].kind).toBe('boss');
    expect(result.run.battle?.enemies[0].speciesId).toBe(run.map.bossSpeciesId);
  });

  it('puts a fixed gatekeeper row on floor 7 that every path crosses, and previews it', () => {
    const seed = 11;
    const map = generateMap(seed);
    const row = map.rows[GATEKEEPER_ROW];
    expect(GATEKEEPER_ROW).toBe(6);
    expect(row.map((node) => node.type)).toEqual(['gatekeeper', 'gatekeeper', 'gatekeeper']);
    expect(getNodeLabel('gatekeeper')).toBe('Gatekeeper');
    expect(getNodeHint('gatekeeper').length).toBeGreaterThan(10);

    // Edges only go down one row, so every path from floor 1 to the boss crosses row 6.
    for (const first of map.rows[0]) {
      const queue = [first.id];
      const seen = new Set([first.id]);
      let hits = 0;
      while (queue.length > 0) {
        const id = queue.shift();
        if (!id) break;
        const node = map.nodes[id];
        if (node.row === GATEKEEPER_ROW) {
          expect(node.type).toBe('gatekeeper');
          hits += 1;
        }
        for (const nextId of node.next) {
          if (!seen.has(nextId)) {
            seen.add(nextId);
            queue.push(nextId);
          }
        }
      }
      expect(hits).toBeGreaterThan(0);
    }

    const run = createRun('emberkit', { seed });
    const preview = getNodePreview(run, map.rows[GATEKEEPER_ROW][1]);
    expect(preview.type).toBe('gatekeeper');
    expect(preview.encounters.map((entry) => entry.speciesId)).toEqual([getGatekeeperSpecies(seed)]);
    expect(preview.encounters[0].role).toBe('elite');
    expect(preview.rewards.join(' ')).toContain('held items');
  });

  it('picks a deterministic gatekeeper species and trainer for a seed', () => {
    const picks = new Set<string>();
    for (let seed = 0; seed < 80; seed += 1) {
      const species = getGatekeeperSpecies(seed);
      expect(ELITE_IDS).toContain(species);
      expect(getGatekeeperSpecies(seed)).toBe(species);
      expect(getGatekeeperName(seed).length).toBeGreaterThan(0);
      expect(getGatekeeperTrainerName(seed, species).length).toBeGreaterThan(0);
      picks.add(species);
    }
    expect(picks.size).toBeGreaterThan(1);
  });

  it('is deterministic for a seed and varied across seeds', () => {
    for (const seed of [0, 7, 42, 12345, 0xffffffff]) {
      expect(generateMap(seed)).toEqual(generateMap(seed));
      expect(generateRowTypes(seed)).toEqual(generateRowTypes(seed));
    }

    const signatures = new Set<string>();
    for (let seed = 0; seed < 50; seed += 1) {
      signatures.add(generateRowTypes(seed).map((row) => row.join(',')).join('|'));
    }
    expect(signatures.size).toBeGreaterThanOrEqual(10);

    const edgeSignatures = new Set<string>();
    for (let seed = 0; seed < 30; seed += 1) {
      const map = generateMap(seed);
      edgeSignatures.add(
        Object.values(map.nodes)
          .map((node) => `${node.id}:${node.next.join('+')}`)
          .sort()
          .join(';'),
      );
    }
    expect(edgeSignatures.size).toBeGreaterThanOrEqual(10);
  });

  it('keeps every node connected: incoming, outgoing, and reachable from every floor-1 node', () => {
    for (const seed of SEEDS) {
      const map = generateMap(seed);

      // Every node has prev/next links that mirror each other.
      for (const node of Object.values(map.nodes)) {
        for (const nextId of node.next) {
          const target = map.nodes[nextId];
          expect(target, `${seed}: ${node.id} -> ${nextId} target missing`).toBeDefined();
          expect(target.prev).toContain(node.id);
          expect(target.row).toBe(node.row + 1);
        }
        for (const prevId of node.prev) {
          const source = map.nodes[prevId];
          expect(source, `${seed}: ${node.id} <- ${prevId} source missing`).toBeDefined();
          expect(source.next).toContain(node.id);
          expect(source.row).toBe(node.row - 1);
        }
      }

      for (let row = 0; row < ACT_ROWS; row += 1) {
        for (const node of map.rows[row]) expect(node.next.length).toBeGreaterThan(0);
      }
      for (let row = 1; row <= ACT_ROWS; row += 1) {
        for (const node of map.rows[row]) expect(node.prev.length).toBeGreaterThan(0);
      }

      const boss = map.nodes[map.bossId];
      expect(boss.next).toEqual([]);
      expect([...boss.prev].sort()).toEqual(map.rows[ACT_ROWS - 1].map((node) => node.id).sort());

      for (const firstNode of map.rows[0]) {
        expect(canReachBoss(map, firstNode.id), `seed ${seed}: ${firstNode.id} cannot reach boss`).toBe(true);
      }
    }
  });

  it('offers the three floor-1 nodes as the first available choices', () => {
    for (const seed of [1, 2, 3, 99]) {
      const run = createRun('emberkit', { seed });
      const available = getAvailableNodes(run);
      expect(available).toHaveLength(3);
      expect(available.map((node) => node.id).sort()).toEqual(run.map.rows[0].map((node) => node.id).sort());
      expect(available.every((node) => node.type === 'wild' && node.row === 0)).toBe(true);
    }
  });
});

function makeNode(id: string, row: number, col: number, next: string[]): MapNode {
  return { id, row, col, type: row === 3 ? 'boss' : 'wild', next, prev: [] };
}

function routeTestRun(): RunState {
  const base = createRun('emberkit', { seed: 1 });
  const a = makeNode('a', 0, 0, ['b', 'c']);
  const b = makeNode('b', 1, 0, ['d']);
  const c = makeNode('c', 1, 1, ['e']);
  const d = makeNode('d', 2, 0, ['f']);
  const e = makeNode('e', 2, 1, ['f']);
  const f = makeNode('f', 3, 0, []);
  const u = makeNode('u', 2, 2, []);
  for (const node of [a, b, c, d, e, f, u]) {
    node.prev = Object.values({ a, b, c, d, e, f, u })
      .filter((candidate) => candidate.next.includes(node.id))
      .map((candidate) => candidate.id);
  }
  return {
    ...base,
    path: ['a'],
    phase: 'map',
    currentNodeId: null,
    map: {
      rows: [[a], [b, c], [d, e, u], [f]],
      nodes: { a, b, c, d, e, f, u },
      bossId: 'f',
    },
  };
}

describe('map route preview', () => {
  it('returns a one-stop route for an available next node', () => {
    const run = createRun('emberkit', { seed: 7 });
    const available = getAvailableNodes(run);
    const preview = getRoutePreview(run, available[1].id);
    expect(preview).not.toBeNull();
    expect(preview?.target.id).toBe(available[1].id);
    expect(preview?.reachable).toBe(true);
    expect(preview?.startAvailable?.id).toBe(available[1].id);
    expect(preview?.route.map((node) => node.id)).toEqual([available[1].id]);
  });

  it('finds the shortest route and breaks ties by available-stop order', () => {
    const run = routeTestRun();
    const preview = getRoutePreview(run, 'f');
    expect(preview?.reachable).toBe(true);
    expect(preview?.startAvailable?.id).toBe('b');
    expect(preview?.route.map((node) => node.id)).toEqual(['b', 'd', 'f']);
    // Repeated calls are deterministic and do not mutate the run.
    expect(getRoutePreview(run, 'f')).toEqual(preview);

    // With the same-length route removed from the first start, the second start wins.
    const shorter = routeTestRun();
    const b = shorter.map.nodes.b;
    b.next = [];
    const second = getRoutePreview(shorter, 'f');
    expect(second?.startAvailable?.id).toBe('c');
    expect(second?.route.map((node) => node.id)).toEqual(['c', 'e', 'f']);
  });

  it('reports unreachable future nodes and visited nodes without inventing a route', () => {
    const run = routeTestRun();
    const preview = getRoutePreview(run, 'u');
    expect(preview).toMatchObject({ reachable: false, route: [], startAvailable: null });
    expect(preview?.target.id).toBe('u');

    const visitedRun: RunState = { ...run, path: ['a', 'b'] };
    expect(getAvailableNodes(visitedRun).map((node) => node.id)).toEqual(['d']);
    const visitedPreview = getRoutePreview(visitedRun, 'b');
    expect(visitedPreview?.reachable).toBe(false);
    expect(visitedPreview?.route).toEqual([]);
    expect(visitedPreview?.startAvailable).toBeNull();
  });

  it('returns null for a node id that is not on the map', () => {
    const run = routeTestRun();
    expect(getRoutePreview(run, 'missing')).toBeNull();
  });

  it('builds valid, minimal routes on generated maps', () => {
    for (const seed of [0, 1, 2, 7, 42, 1337]) {
      const base = createRun('emberkit', { seed });
      const first = base.map.rows[0][1];
      const second = base.map.nodes[first.next[0]];
      const run: RunState = { ...base, path: [first.id, second.id], phase: 'map', currentNodeId: null };
      const available = getAvailableNodes(run);
      const availableIds = new Set(available.map((node) => node.id));

      for (const node of Object.values(run.map.nodes)) {
        const preview = getRoutePreview(run, node.id);
        expect(preview).not.toBeNull();
        expect(preview?.target.id).toBe(node.id);
        if (!preview?.reachable) {
          expect(preview?.route).toEqual([]);
          expect(preview?.startAvailable).toBeNull();
          continue;
        }
        expect(preview.route.length).toBeGreaterThan(0);
        expect(preview.startAvailable).not.toBeNull();
        expect(availableIds.has(preview.route[0].id)).toBe(true);
        expect(preview.route[0].id).toBe(preview.startAvailable?.id);
        expect(preview.route[preview.route.length - 1].id).toBe(node.id);
        for (let i = 0; i < preview.route.length - 1; i += 1) {
          expect(preview.route[i].next).toContain(preview.route[i + 1].id);
        }
        if (availableIds.has(node.id)) {
          expect(preview.route.map((step) => step.id)).toEqual([node.id]);
        }
        if (node.id === run.path[0] || node.id === run.path[1]) {
          expect(preview.reachable).toBe(false);
        }
      }
    }
  });
});
