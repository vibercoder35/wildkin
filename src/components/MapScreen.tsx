import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowUpRight,
  Check,
  Crown,
  Flame,
  PawPrint,
  ShoppingBag,
  Sparkles,
  Swords,
} from 'lucide-react';
import { sfx } from '../audio/sound';
import { getAvailableNodes, getFloorNumber, getNodeHint, getNodeLabel, getTotalFloorNumber } from '../game/map';
import type { GameActions } from '../game/useGame';
import type { MapNode, NodeType, RunState } from '../game/types';
import { ACT_ROWS } from '../game/types';
import { PartyPanel } from './PartyViews';
import { RunHud } from './RunHud';

export interface MapScreenProps {
  run: RunState;
  actions: GameActions;
  muted: boolean;
  onMute: () => void;
  onDeck: () => void;
  onBag: () => void;
  onMenu: () => void;
}

/* Coordinates match the SVG viewBox 360 × 1208. */
const VB_W = 360;
const VB_H = 1208;
const PAD_TOP = 84;
const ROW_H = 90;
const COL_X = [64, 180, 296];
const BOSS_X = 180;

function nodeX(node: MapNode): number {
  if (node.type === 'boss') return BOSS_X;
  return COL_X[node.col] ?? 180;
}

function nodeY(row: number): number {
  if (row >= ACT_ROWS) return PAD_TOP;
  return PAD_TOP + (ACT_ROWS - row) * ROW_H;
}

const NODE_SHORT: Record<NodeType, string> = {
  wild: 'Wild Encounter',
  elite: 'Trainer Elite',
  rest: 'Rest Site',
  shop: 'Wandering Shop',
  event: 'Mystery Event',
  boss: 'Grove Warden',
};

function NodeIcon({ type, size = 24 }: { type: NodeType; size?: number }) {
  switch (type) {
    case 'wild':
      return <PawPrint size={size} strokeWidth={2.4} aria-hidden="true" />;
    case 'elite':
      return <Swords size={size} strokeWidth={2.4} aria-hidden="true" />;
    case 'rest':
      return <Flame size={size} strokeWidth={2.4} aria-hidden="true" />;
    case 'shop':
      return <ShoppingBag size={size} strokeWidth={2.4} aria-hidden="true" />;
    case 'event':
      return <Sparkles size={size} strokeWidth={2.4} aria-hidden="true" />;
    case 'boss':
      return <Crown size={size} strokeWidth={2.4} aria-hidden="true" />;
  }
}

export function MapScreen({ run, actions, muted, onMute, onDeck, onBag, onMenu }: MapScreenProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const available = useMemo(() => getAvailableNodes(run), [run]);
  const availableIds = useMemo(() => new Set(available.map((n) => n.id)), [available]);
  const pathIndex = useMemo(() => {
    const map: Record<string, number> = {};
    run.path.forEach((id, index) => {
      map[id] = index;
    });
    return map;
  }, [run.path]);
  const lastCompletedId = run.path.length > 0 ? run.path[run.path.length - 1] : null;
  const selectedNode = selectedId ? run.map.nodes[selectedId] ?? null : null;
  const selectedAvailable = selectedNode ? availableIds.has(selectedNode.id) : false;
  const selectedVisited = selectedNode ? selectedNode.id in pathIndex : false;

  /* Reset selection and bring the active part of the Spire into view when the path changes. */
  useEffect(() => {
    setSelectedId(null);
    const anchorPool = available.length > 0 ? available : run.map.rows[Math.min(ACT_ROWS, run.path.length)];
    const anchor = anchorPool[Math.floor(anchorPool.length / 2)];
    if (!anchor) return;
    const timer = window.setTimeout(() => {
      const container = scrollRef.current;
      const el = nodeRefs.current[anchor.id];
      if (!container || !el) return;
      const targetTop = el.offsetTop - container.clientHeight * 0.6;
      container.scrollTo({ top: Math.max(0, targetTop), behavior: 'auto' });
    }, 60);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run.path.length]);

  const edges = useMemo(() => {
    const list: Array<{
      key: string;
      d: string;
      status: 'visited' | 'open' | 'future';
    }> = [];
    for (const node of Object.values(run.map.nodes)) {
      for (const nextId of node.next) {
        const to = run.map.nodes[nextId];
        if (!to) continue;
        const x1 = nodeX(node);
        const y1 = nodeY(node.row);
        const x2 = nodeX(to);
        const y2 = nodeY(to.row);
        const d = x1 === x2 ? `M ${x1} ${y1} L ${x2} ${y2}` : `M ${x1} ${y1} C ${x1} ${y1 - 36}, ${x2} ${y2 + 36}, ${x2} ${y2}`;
        let status: 'visited' | 'open' | 'future' = 'future';
        const fromIdx = pathIndex[node.id];
        if (fromIdx !== undefined && run.path[fromIdx + 1] === nextId) status = 'visited';
        else if (node.id === lastCompletedId && availableIds.has(nextId)) status = 'open';
        list.push({ key: `${node.id}->${nextId}`, d, status });
      }
    }
    return list;
  }, [run.map.nodes, pathIndex, lastCompletedId, availableIds]);

  const handleNodeClick = (node: MapNode) => {
    setSelectedId(node.id);
    sfx.play('select');
  };

  const travel = () => {
    if (!selectedNode || !selectedAvailable) return;
    sfx.play('click');
    actions.selectNode(selectedNode.id);
  };

  const floor = getFloorNumber(run);
  const summitLeg = run.summitLeg ?? 0;
  const isSummit = summitLeg > 0;
  const totalFloor = getTotalFloorNumber(run);

  const allNodesChronological = useMemo(() => {
    const out: MapNode[] = [];
    for (let r = ACT_ROWS; r >= 0; r -= 1) {
      for (const node of run.map.rows[r]) out.push(node);
    }
    return out;
  }, [run.map.rows]);

  return (
    <div className="map-screen">
      <RunHud
        run={run}
        onDeck={onDeck}
        onBag={onBag}
        onMenu={onMenu}
        muted={muted}
        onMute={onMute}
      />

      <div className="map-layout">
        <div className="map-board">
          <div className="map-scroll" ref={scrollRef}>
            <div className="map-canvas">
              <div className="map-heading">
                <span className="map-heading__kicker">{isSummit ? `Summit ${summitLeg}` : 'Act I'}</span>
                <h2>{isSummit ? 'The Summit Above' : 'The Verdant Spire'}</h2>
                <p>
                  {isSummit
                    ? `Floor ${totalFloor} overall · Climb toward the Warden’s crown`
                    : `Climb from floor ${floor} toward the Warden’s crown`}
                </p>
              </div>

              <svg
                className="map-edges"
                viewBox={`0 0 ${VB_W} ${VB_H}`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {edges.map((edge) => (
                  <path key={edge.key} d={edge.d} className={`map-edge map-edge--${edge.status}`} />
                ))}
              </svg>

              {allNodesChronological.map((node) => {
                const isAvailable = availableIds.has(node.id);
                const isVisited = node.id in pathIndex;
                const isSelected = selectedId === node.id;
                const isLast = node.id === lastCompletedId;
                const isBoss = node.type === 'boss';
                const stateClass = isVisited ? 'is-visited' : isAvailable ? 'is-available' : 'is-future';
                const left = `${(nodeX(node) / VB_W) * 100}%`;
                const top = `${(nodeY(node.row) / VB_H) * 100}%`;
                const stateText = isVisited ? 'cleared' : isAvailable ? 'available' : 'locked path';
                return (
                  <button
                    key={node.id}
                    ref={(el) => {
                      nodeRefs.current[node.id] = el;
                    }}
                    type="button"
                    className={`map-node map-node--${node.type} ${stateClass} ${isSelected ? 'is-selected' : ''} ${isLast ? 'is-current' : ''} ${isBoss ? 'map-node--boss' : ''}`}
                    style={{ left, top } as CSSProperties}
                    onClick={() => handleNodeClick(node)}
                    aria-label={`${getNodeLabel(node.type)}, ${isSummit ? `Summit ${summitLeg}, ` : ''}floor ${Math.min(ACT_ROWS + 1, node.row + 1)}, ${stateText}`}
                    aria-pressed={isSelected}
                    title={`${getNodeLabel(node.type)} · ${isSummit ? `Summit ${summitLeg} · ` : ''}Floor ${Math.min(ACT_ROWS + 1, node.row + 1)}`}
                  >
                    <NodeIcon type={node.type} size={isBoss ? 27 : 22} />
                    {isVisited ? (
                      <span className="map-node__done" aria-hidden="true">
                        <Check size={12} strokeWidth={3.2} />
                      </span>
                    ) : null}
                    {isLast ? (
                      <span className="map-node__here" aria-hidden="true">
                        <span />
                      </span>
                    ) : null}
                    {isBoss ? <span className="map-node__boss-tag">Warden</span> : null}
                  </button>
                );
              })}

              <div className="map-footnote" aria-hidden="true">
                <span />
                <p>Every path ends at the crown.</p>
                <span />
              </div>
            </div>
          </div>

          <div className="map-legend" aria-hidden="true">
            <span>
              <i className="legend-dot legend-dot--wild" /> Wild
            </span>
            <span>
              <i className="legend-dot legend-dot--elite" /> Elite
            </span>
            <span>
              <i className="legend-dot legend-dot--event" /> Event
            </span>
            <span>
              <i className="legend-dot legend-dot--shop" /> Shop
            </span>
            <span>
              <i className="legend-dot legend-dot--rest" /> Rest
            </span>
          </div>
        </div>

        <aside className="map-aside">
          <div className="map-stop surface">
            <div className="map-stop__head">
              <span className={`map-stop__badge map-stop__badge--${selectedNode ? selectedNode.type : 'wild'}`}>
                {selectedNode ? <NodeIcon type={selectedNode.type} size={22} /> : <Crown size={21} aria-hidden="true" />}
              </span>
              <div className="map-stop__title">
                <span className="label">
                  {selectedNode
                    ? `${isSummit ? `Summit ${summitLeg} · ` : ''}Floor ${Math.min(ACT_ROWS + 1, selectedNode.row + 1)}`
                    : isSummit
                      ? `Summit ${summitLeg} · Floor ${floor} of ${ACT_ROWS + 1}`
                      : `Floor ${floor} of ${ACT_ROWS + 1}`}
                </span>
                <h2>{selectedNode ? getNodeLabel(selectedNode.type) : 'Choose your path'}</h2>
              </div>
            </div>
            <p className="map-stop__hint">
              {selectedNode
                ? selectedAvailable
                  ? getNodeHint(selectedNode.type)
                  : selectedVisited
                    ? 'You already cleared this stop. Pick a glowing node to move on.'
                    : 'This stop is not connected to your current path. Pick a glowing node instead.'
                : 'The Spire forks ahead. Tap a glowing node to preview the encounter waiting there.'}
            </p>
            {selectedNode?.type === 'elite' ? (
              <p className="map-stop__extra">Rewards: extra gold, a held item, and a rarer card choice.</p>
            ) : null}
            {selectedNode?.type === 'shop' ? (
              <p className="map-stop__extra">Stock is fixed for this stop. Card removal is limited to once per shop.</p>
            ) : null}
            <button
              type="button"
              className="btn btn-primary btn-block map-travel"
              disabled={!selectedNode || !selectedAvailable}
              onClick={travel}
            >
              {selectedNode && selectedAvailable ? (
                <>
                  Enter {NODE_SHORT[selectedNode.type]}
                  <ArrowUpRight size={18} aria-hidden="true" />
                </>
              ) : (
                'Select a glowing node'
              )}
            </button>
          </div>

          <div className="map-side-info surface">
            <div className="map-side-info__top">
              <div>
                <span className="label">{isSummit ? `Summit ${summitLeg} · Floor` : 'Floor'}</span>
                <strong>{isSummit ? totalFloor : floor} {!isSummit ? <span>/ {ACT_ROWS + 1}</span> : null}</strong>
              </div>
              <div>
                <span className="label">Caught</span>
                <strong>{run.totalCaught}</strong>
              </div>
              <div>
                <span className="label">Won</span>
                <strong>{run.battlesWon}</strong>
              </div>
            </div>
            <PartyPanel run={run} compact />
          </div>
        </aside>
      </div>
    </div>
  );
}

export default MapScreen;
