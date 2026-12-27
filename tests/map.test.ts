import { describe, expect, it } from 'vitest';
import { BOSS_NODE_ID, generateMap, generateRowTypes, getAvailableNodes } from '../src/game/map';
import { createRun } from '../src/game/run';
import type { GameMap, NodeType } from '../src/game/types';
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

describe('Verdant Spire map generation', () => {
  it('keeps the same row mix, node counts, and pacing rules for every seed', () => {
    for (const seed of SEEDS) {
      const map = generateMap(seed);
      const rowTypes = generateRowTypes(seed);

      expect(map.rows).toHaveLength(ACT_ROWS + 1);
      expect(map.rows[ACT_ROWS]).toHaveLength(1);
      expect(rowTypes).toHaveLength(ACT_ROWS);

      // Floor 1 is all wild encounters; floor 12 is all rest sites.
      expect(rowTypes[0]).toEqual(['wild', 'wild', 'wild']);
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

      // Totals across the 12 node rows: 36 nodes.
      const counts: Record<NodeType, number> = { wild: 0, elite: 0, event: 0, shop: 0, rest: 0, boss: 0 };
      for (let row = 0; row < ACT_ROWS; row += 1) {
        for (const node of map.rows[row]) counts[node.type] += 1;
      }
      expect(counts).toEqual({ wild: 19, elite: 5, event: 4, shop: 3, rest: 5, boss: 0 });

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
