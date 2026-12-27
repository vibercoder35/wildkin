import type { GameMap, MapNode, NodeType, RunState } from './types';
import { ACT_ROWS } from './types';

/** Small deterministic PRNG (mulberry32). */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng: () => number, maxExclusive: number): number {
  return Math.floor(rng() * maxExclusive);
}

export function pickOne<T>(rng: () => number, list: T[]): T {
  return list[randInt(rng, list.length)];
}

export function shuffleWithRng<T>(rng: () => number, list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = randInt(rng, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Row recipe for the Verdant Spire (12 node rows + boss = 13 floors).
 * Three columns per row. Edge patterns between rows always keep every node
 * reachable and leave real branching choices.
 */
const ROW_TYPES: NodeType[][] = [
  ['wild', 'wild', 'wild'], // row 0  (floor 1)
  ['wild', 'wild', 'wild'], // row 1  (floor 2)
  ['event', 'wild', 'event'], // row 2  (floor 3)
  ['elite', 'wild', 'elite'], // row 3  (floor 4)
  ['wild', 'shop', 'wild'], // row 4  (floor 5)
  ['event', 'elite', 'event'], // row 5  (floor 6)
  ['rest', 'wild', 'rest'], // row 6  (floor 7)
  ['wild', 'shop', 'wild'], // row 7  (floor 8)
  ['wild', 'event', 'wild'], // row 8  (floor 9)
  ['elite', 'wild', 'elite'], // row 9  (floor 10)
  ['wild', 'shop', 'wild'], // row 10 (floor 11)
  ['rest', 'rest', 'rest'], // row 11 (floor 12)
];

type EdgePattern = 'right' | 'left' | 'outward' | 'inward';

function patternEdges(pattern: EdgePattern, cols: number): Array<[number, number]> {
  const edges: Array<[number, number]> = [];
  for (let c = 0; c < cols; c += 1) {
    if (pattern === 'right') {
      edges.push([c, c]);
      if (c + 1 < cols) edges.push([c, c + 1]);
    } else if (pattern === 'left') {
      edges.push([c, c]);
      if (c - 1 >= 0) edges.push([c, c - 1]);
    } else if (pattern === 'outward') {
      if (c === 1 && cols === 3) {
        edges.push([1, 0], [1, 1], [1, 2]);
      } else {
        edges.push([c, c]);
      }
    } else {
      // inward: outer lanes converge on the center, center stays center
      if (c === 1 && cols === 3) {
        edges.push([1, 1]);
      } else {
        edges.push([c, c]);
        if (cols === 3) edges.push([c, 1]);
      }
    }
  }
  return edges;
}

function cellId(row: number, col: number): string {
  return `n-${row}-${col}`;
}

export const BOSS_NODE_ID = 'boss';

/** Generate the branching 13-floor map for a run. */
export function generateMap(seed: number): GameMap {
  const rng = createRng(seed ^ 0x9e3779b9);
  const cols = 3;
  const nodes: Record<string, MapNode> = {};
  const rows: MapNode[][] = [];

  for (let row = 0; row < ACT_ROWS; row += 1) {
    const rowNodes: MapNode[] = [];
    for (let col = 0; col < cols; col += 1) {
      const node: MapNode = {
        id: cellId(row, col),
        row,
        col,
        type: ROW_TYPES[row][col],
        next: [],
        prev: [],
      };
      nodes[node.id] = node;
      rowNodes.push(node);
    }
    rows.push(rowNodes);
  }

  const boss: MapNode = {
    id: BOSS_NODE_ID,
    row: ACT_ROWS,
    col: 1,
    type: 'boss',
    next: [],
    prev: [],
  };
  nodes[boss.id] = boss;
  rows.push([boss]);

  const edgePatterns: EdgePattern[] = ['right', 'left', 'outward', 'inward'];
  for (let row = 0; row < ACT_ROWS - 1; row += 1) {
    const pattern = pickOne(rng, edgePatterns);
    const edges = patternEdges(pattern, cols);
    for (const [fromCol, toCol] of edges) {
      const from = nodes[cellId(row, fromCol)];
      const to = nodes[cellId(row + 1, toCol)];
      if (!from.next.includes(to.id)) from.next.push(to.id);
      if (!to.prev.includes(from.id)) to.prev.push(from.id);
    }
  }

  // Every floor-12 node leads to the boss.
  const lastRow = rows[ACT_ROWS - 1];
  for (const node of lastRow) {
    if (!node.next.includes(boss.id)) node.next.push(boss.id);
    if (!boss.prev.includes(node.id)) boss.prev.push(node.id);
  }

  // Safety net: guarantee every node has an outgoing (except boss) and incoming (except row 0).
  for (let row = 0; row < ACT_ROWS; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const node = nodes[cellId(row, col)];
      if (row > 0 && node.prev.length === 0) {
        const prev = nodes[cellId(row - 1, col)];
        prev.next.push(node.id);
        node.prev.push(prev.id);
      }
      if (node.next.length === 0) {
        const next = nodes[cellId(row + 1, col)];
        node.next.push(next.id);
        next.prev.push(node.id);
      }
    }
  }

  return { rows, nodes, bossId: boss.id };
}

/** Nodes the player can travel to next. */
export function getAvailableNodes(run: RunState): MapNode[] {
  if (run.phase !== 'map') return [];
  if (run.path.length === 0) return run.map.rows[0].slice();
  const lastId = run.path[run.path.length - 1];
  const last = run.map.nodes[lastId];
  if (!last) return [];
  return last.next.map((id) => run.map.nodes[id]).filter(Boolean);
}

export function getCurrentNode(run: RunState): MapNode | null {
  if (!run.currentNodeId) return null;
  return run.map.nodes[run.currentNodeId] ?? null;
}

export function getLastCompletedNode(run: RunState): MapNode | null {
  if (run.path.length === 0) return null;
  return run.map.nodes[run.path[run.path.length - 1]] ?? null;
}

/** 1-based floor number currently being played (13 = boss). */
export function getFloorNumber(run: RunState): number {
  const node = getCurrentNode(run);
  if (node) return Math.min(ACT_ROWS + 1, node.row + 1);
  return Math.min(ACT_ROWS + 1, run.path.length + 1);
}

export function getNodeLabel(type: NodeType): string {
  switch (type) {
    case 'wild':
      return 'Wild Encounter';
    case 'elite':
      return 'Trainer Elite';
    case 'rest':
      return 'Rest Site';
    case 'shop':
      return 'Wandering Shop';
    case 'event':
      return 'Mystery Event';
    case 'boss':
      return 'Grove Warden';
  }
}

export function getNodeHint(type: NodeType): string {
  switch (type) {
    case 'wild':
      return 'Battle a wild wildkin. Weaken it below 30% HP to catch it.';
    case 'elite':
      return 'A trainer’s ace guards this path. Win for gold, a relic, and a rare card.';
    case 'rest':
      return 'Heal the party or upgrade one card in your deck.';
    case 'shop':
      return 'Spend gold on relics, cards, and removing a card from your deck.';
    case 'event':
      return 'Something strange waits in the roots. Choose how to respond.';
    case 'boss':
      return 'Gloomstag, Warden of the Verdant Crown. Defeat it to finish the run.';
  }
}
