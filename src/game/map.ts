import { BOSS_ID, BOSS_IDS } from '../data/monsters';
import type { GameMap, LandmarkKind, MapNode, NodeType, RunState } from './types';
import { ACT_ROWS } from './types';
import { createRng, mixSeed } from './rng';
import { hashString } from './seed';
import { GATEKEEPER_ROW } from './gatekeeper';

export { GATEKEEPER_ROW } from './gatekeeper';

export { createRng } from './rng';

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
 * Row recipes for the Verdant Spire (12 node rows + boss = 13 floors).
 *
 * Row 1 (index 0) is always all wild encounters, floor 7 (row index 6) is
 * always the gatekeeper row, and row 12 (index 11) is always all rest sites.
 * The other middle rows are shuffled from a seeded menu: 1 wild row, 3 shop
 * rows, 1 rest row, 2 elite rows (2+2 elites) and 2 event rows (2+2 events).
 * Shops never sit on adjacent floors, and the middle rest row lands between
 * floors 4 and 10. Every run has the same overall mix, but each seed arranges
 * it differently.
 *
 * Two rare landmark stops replace wild cells in those middle rows. They are
 * two different kinds from the landmark pool, at most one of each per map,
 * and always sit on different rows.
 */

export const LANDMARK_KINDS: readonly LandmarkKind[] = ['nest', 'well', 'shrine'];

type RowTag = 'wild' | 'shop' | 'rest' | 'elite' | 'event' | 'gatekeeper';

interface RowRecipe {
  tag: RowTag;
  cells: NodeType[];
}

const COLS = 3;

function eliteRow(rng: () => number, count: 1 | 2): NodeType[] {
  if (count === 1) {
    const row: NodeType[] = ['wild', 'wild', 'wild'];
    row[randInt(rng, COLS)] = 'elite';
    return row;
  }
  const wildCol = randInt(rng, COLS);
  return Array.from({ length: COLS }, (_, col) => (col === wildCol ? 'wild' : 'elite'));
}

function eventRow(rng: () => number): NodeType[] {
  const wildCol = randInt(rng, COLS);
  return Array.from({ length: COLS }, (_, col) => (col === wildCol ? 'wild' : 'event'));
}

function buildMiddleRecipes(rng: () => number): RowRecipe[] {
  const recipes: RowRecipe[] = [{ tag: 'wild', cells: ['wild', 'wild', 'wild'] }];

  for (let i = 0; i < 3; i += 1) {
    const cells: NodeType[] = ['wild', 'wild', 'wild'];
    cells[randInt(rng, COLS)] = 'shop';
    recipes.push({ tag: 'shop', cells });
  }

  {
    const wildCol = randInt(rng, COLS);
    const cells: NodeType[] = Array.from({ length: COLS }, (_, col) => (col === wildCol ? 'wild' : 'rest'));
    recipes.push({ tag: 'rest', cells });
  }

  recipes.push({ tag: 'elite', cells: eliteRow(rng, 2) });
  recipes.push({ tag: 'elite', cells: eliteRow(rng, 2) });

  recipes.push({ tag: 'event', cells: eventRow(rng) });
  recipes.push({ tag: 'event', cells: eventRow(rng) });

  return recipes;
}

function recipesRespectRules(rows: RowRecipe[]): boolean {
  // Final row index once the fixed gatekeeper row is inserted at GATEKEEPER_ROW.
  const gateIndex = GATEKEEPER_ROW - 1;
  const finalRow = (index: number) => index + 1 + (index >= gateIndex ? 1 : 0);
  const restIndex = rows.findIndex((row) => row.tag === 'rest');
  if (restIndex < 0) return false;
  // Row position 0 in this list is floor 2; the middle rest row must land on floors 4–10 (rows 3–9).
  const restRow = finalRow(restIndex);
  if (restRow < 3 || restRow > 9 || restRow === GATEKEEPER_ROW) return false;
  const shopRows = rows
    .map((row, index) => (row.tag === 'shop' ? finalRow(index) : -1))
    .filter((index) => index >= 0);
  for (let i = 1; i < shopRows.length; i += 1) {
    if (shopRows[i] - shopRows[i - 1] <= 1) return false;
  }
  return true;
}

/**
 * Replace one wild cell in each of two different middle rows with two different
 * landmark types. Uses the passed seeded RNG so placement is deterministic.
 */
function placeLandmarks(rng: () => number, rows: NodeType[][]): void {
  const candidateRows: number[] = [];
  for (let row = 1; row < ACT_ROWS - 1; row += 1) {
    if (rows[row]?.some((type) => type === 'wild')) candidateRows.push(row);
  }
  if (candidateRows.length < 2) return;

  const kinds = shuffleWithRng(rng, [...LANDMARK_KINDS]).slice(0, 2);
  const chosenRows = shuffleWithRng(rng, candidateRows).slice(0, 2);
  for (let i = 0; i < kinds.length; i += 1) {
    const row = chosenRows[i];
    const wildCols = rows[row]
      .map((type, col) => (type === 'wild' ? col : -1))
      .filter((col) => col >= 0);
    if (wildCols.length === 0) continue;
    const col = wildCols[randInt(rng, wildCols.length)];
    rows[row][col] = kinds[i];
  }
}

/**
 * Replace one wild cell on a Summit map with a Warden's Cache stop. Uses its own
 * seeded RNG so base Spire map layouts stay exactly the same.
 */
function placeSummitCache(seed: number, rows: NodeType[][]): void {
  const candidates: Array<{ row: number; col: number }> = [];
  for (let row = 1; row < ACT_ROWS - 1; row += 1) {
    for (let col = 0; col < rows[row].length; col += 1) {
      if (rows[row][col] === 'wild') candidates.push({ row, col });
    }
  }
  if (candidates.length === 0) return;
  const rng = createRng((seed ^ 0x63616368) >>> 0);
  const chosen = candidates[randInt(rng, candidates.length)];
  rows[chosen.row][chosen.col] = 'cache';
}

/** Seeded row types for all 12 node rows (index 0 = floor 1, index 11 = floor 12). */
export function generateRowTypes(seed: number): NodeType[][] {
  const rng = createRng((seed ^ 0x51ed270b) >>> 0);
  const base = buildMiddleRecipes(rng);
  let middle = base;
  for (let attempt = 0; attempt < 400; attempt += 1) {
    middle = shuffleWithRng(rng, base);
    if (recipesRespectRules(middle)) break;
  }

  // Floor 7 is always the gatekeeper row: every path passes through it.
  const gatekeeperRow: RowRecipe = {
    tag: 'gatekeeper',
    cells: ['gatekeeper', 'gatekeeper', 'gatekeeper'],
  };
  const gateIndex = GATEKEEPER_ROW - 1;
  middle = [...middle.slice(0, gateIndex), gatekeeperRow, ...middle.slice(gateIndex)];

  const rows: NodeType[][] = [['wild', 'wild', 'wild']];
  for (const recipe of middle) rows.push([...recipe.cells]);
  rows.push(['rest', 'rest', 'rest']);
  placeLandmarks(rng, rows);
  return rows;
}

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

/** Deterministic Grove Warden species for a run seed. */
export function getBossSpeciesForSeed(seed: number): string {
  const index = hashString(`boss-species:${seed}`) % BOSS_IDS.length;
  return BOSS_IDS[index] ?? BOSS_ID;
}

/** Deterministic map seed for a Summit leg; the base seed always gives the same Summit. */
export function summitMapSeed(seed: number, leg: number): number {
  const safeLeg = Math.max(1, Math.floor(leg));
  const mixed = ((Number(seed) >>> 0) ^ Math.imul(safeLeg, 0x7f4a7c15)) >>> 0;
  return mixSeed(mixed);
}

/** Grove Warden recorded on a map. Older maps without one fall back to the classic boss. */
export function getMapBossSpecies(map: Pick<GameMap, 'bossSpeciesId'> | null | undefined): string {
  const id = map?.bossSpeciesId;
  return typeof id === 'string' && BOSS_IDS.includes(id) ? id : BOSS_ID;
}

/** Generate the branching 13-floor map for a run. */
export function generateMap(seed: number): GameMap {
  return buildMap(seed, false);
}

/** Generate a Summit leg map. It has the same layout rules plus one Warden's Cache stop. */
export function generateSummitMap(seed: number): GameMap {
  return buildMap(seed, true);
}

function buildMap(seed: number, summit: boolean): GameMap {
  const rng = createRng((seed ^ 0x9e3779b9) >>> 0);
  const rowTypes = generateRowTypes(seed);
  if (summit) placeSummitCache(seed, rowTypes);
  const cols = COLS;
  const nodes: Record<string, MapNode> = {};
  const rows: MapNode[][] = [];

  for (let row = 0; row < ACT_ROWS; row += 1) {
    const rowNodes: MapNode[] = [];
    for (let col = 0; col < cols; col += 1) {
      const node: MapNode = {
        id: cellId(row, col),
        row,
        col,
        type: rowTypes[row]?.[col] ?? 'wild',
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

  return { rows, nodes, bossId: boss.id, bossSpeciesId: getBossSpeciesForSeed(seed) };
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

export interface RoutePreview {
  target: MapNode;
  reachable: boolean;
  /** Shortest path from an available next stop to the target, inclusive. */
  route: MapNode[];
  /** The available next stop where the route begins, if reachable. */
  startAvailable: MapNode | null;
}

/**
 * Preview the route from one of the currently available next stops to any node.
 * An available target is its own one-stop route. Otherwise this finds the shortest
 * path that follows `next` edges from an available stop, breaking ties by the
 * order of getAvailableNodes (then each node's `next` order).
 */
export function getRoutePreview(run: RunState, targetId: string): RoutePreview | null {
  const target = run.map.nodes[targetId];
  if (!target) return null;

  const available = getAvailableNodes(run);
  const direct = available.find((node) => node.id === targetId);
  if (direct) {
    return { target, reachable: true, route: [direct], startAvailable: direct };
  }

  let best: MapNode[] | null = null;
  let bestStart: MapNode | null = null;

  for (const start of available) {
    if (start.id === targetId) continue;
    const queue: MapNode[] = [start];
    const parent = new Map<string, string | null>([[start.id, null]]);

    for (let head = 0; head < queue.length; head += 1) {
      const node = queue[head];
      if (!node || node.id === targetId) continue;
      for (const nextId of node.next) {
        if (parent.has(nextId)) continue;
        const next = run.map.nodes[nextId];
        if (!next) continue;
        parent.set(nextId, node.id);
        queue.push(next);
      }
    }

    if (!parent.has(targetId)) continue;

    const path: MapNode[] = [];
    let cursor: string | null = targetId;
    while (cursor !== null) {
      const node = run.map.nodes[cursor];
      if (!node) break;
      path.push(node);
      cursor = parent.get(cursor) ?? null;
    }
    path.reverse();
    if (path.length === 0 || path[0].id !== start.id) continue;
    if (best === null || path.length < best.length) {
      best = path;
      bestStart = start;
      if (path.length === 2) break; // Cannot get shorter than one edge from an available stop.
    }
  }

  if (!best) {
    return { target, reachable: false, route: [], startAvailable: null };
  }
  return { target, reachable: true, route: best, startAvailable: bestStart };
}

export function getCurrentNode(run: RunState): MapNode | null {
  if (!run.currentNodeId) return null;
  return run.map.nodes[run.currentNodeId] ?? null;
}

export function getLastCompletedNode(run: RunState): MapNode | null {
  if (run.path.length === 0) return null;
  return run.map.nodes[run.path[run.path.length - 1]] ?? null;
}

/** 1-based floor number within the current climb leg (13 = boss). */
export function getFloorNumber(run: RunState): number {
  const node = getCurrentNode(run);
  if (node) return Math.min(ACT_ROWS + 1, node.row + 1);
  return Math.min(ACT_ROWS + 1, run.path.length + 1);
}

/** Absolute floor across Summit legs: base Spire 1–13, first Summit 14–26, and so on. */
export function getTotalFloorNumber(run: RunState): number {
  return Math.max(0, run.summitLeg ?? 0) * (ACT_ROWS + 1) + getFloorNumber(run);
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
    case 'gatekeeper':
      return 'Gatekeeper';
    case 'nest':
      return 'Wildkin Nest';
    case 'well':
      return 'Star Well';
    case 'shrine':
      return 'Card Shrine';
    case 'cache':
      return 'Warden’s Cache';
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
      return 'A Grove Warden guards the crown of the Verdant Spire. Defeat it to finish the run.';
    case 'gatekeeper':
      return 'A seasoned trainer guards the climb at floor 7. Win for extra gold, a rarer card choice and a choice of three held items.';
    case 'nest':
      return 'Choose one of three wildkin to catch, or take a bond blessing or gold.';
    case 'well':
      return 'Trade gold or HP for a small lasting boon.';
    case 'shrine':
      return 'Duplicate one card, or transform it into a different card of the same rarity (starter and special cards become a reward card).';
    case 'cache':
      return 'Choose one of three Summit boons: healing, max HP, gold, card upgrades or a held item.';
  }
}
