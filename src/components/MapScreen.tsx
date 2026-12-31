import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Compass,
  Copy,
  Crown,
  Egg,
  Flame,
  Gift,
  Info,
  MapPin,
  PawPrint,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Swords,
} from 'lucide-react';
import { sfx } from '../audio/sound';
import {
  getAvailableNodes,
  getFloorNumber,
  getNodeHint,
  getNodeLabel,
  getRoutePreview,
  getTotalFloorNumber,
} from '../game/map';
import { getNodePreview } from '../game/nodePreview';
import { getRunSummitModifier } from '../game/summitModifiers';
import { getRequestDef, getRequestOwnerName, getRequestProgressText } from '../game/requests';
import { getActiveStoryLeads } from '../game/stories';
import { ELEMENT_INFO } from '../game/rules';
import type { GameActions } from '../game/useGame';
import type { MapNode, NodeType, RunState } from '../game/types';
import { ACT_ROWS } from '../game/types';
import { PartyPanel } from './PartyViews';
import { RunHud } from './RunHud';
import '../styles/followup-map.css';
import '../styles/followup-landmarks.css';
import '../styles/summit-modifiers.css';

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

/** Shift the map scroll so a node sits clear of the map edges and the legend. */
function keepNodeInView(
  container: HTMLDivElement | null,
  node: HTMLButtonElement | null | undefined,
): void {
  if (!container || !node) return;
  const box = container.getBoundingClientRect();
  const rect = node.getBoundingClientRect();
  const margin = Math.min(56, Math.max(20, box.height * 0.16));
  const upper = box.top + margin;
  const lower = box.bottom - margin;
  let delta = 0;
  if (rect.top < upper) delta = rect.top - upper;
  else if (rect.bottom > lower) delta = rect.bottom - lower;
  if (delta === 0) return;
  const maxTop = Math.max(0, container.scrollHeight - container.clientHeight);
  container.scrollTo({
    top: Math.min(maxTop, Math.max(0, container.scrollTop + delta)),
    behavior: 'auto',
  });
}

const NODE_SHORT: Record<NodeType, string> = {
  wild: 'Wild Encounter',
  elite: 'Trainer Elite',
  rest: 'Rest Site',
  shop: 'Wandering Shop',
  event: 'Mystery Event',
  boss: 'Grove Warden',
  gatekeeper: 'Gatekeeper',
  nest: 'Wildkin Nest',
  well: 'Star Well',
  shrine: 'Card Shrine',
  cache: 'Warden’s Cache',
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
    case 'gatekeeper':
      return <ShieldCheck size={size} strokeWidth={2.4} aria-hidden="true" />;
    case 'nest':
      return <Egg size={size} strokeWidth={2.4} aria-hidden="true" />;
    case 'well':
      return <Star size={size} strokeWidth={2.4} aria-hidden="true" />;
    case 'shrine':
      return <Copy size={size} strokeWidth={2.4} aria-hidden="true" />;
    case 'cache':
      return <Gift size={size} strokeWidth={2.4} aria-hidden="true" />;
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
  const selectedFuture = Boolean(selectedNode && !selectedAvailable && !selectedVisited);
  const routePreview = useMemo(
    () => (selectedNode ? getRoutePreview(run, selectedNode.id) : null),
    [run, selectedNode],
  );
  const nodePreview = useMemo(
    () => (selectedNode && !selectedVisited ? getNodePreview(run, selectedNode) : null),
    [run, selectedNode, selectedVisited],
  );
  const activeRequest = run.requests?.active ?? null;
  const requestDef = activeRequest ? getRequestDef(activeRequest.defId) : null;
  const storyLeads = useMemo(() => getActiveStoryLeads(run), [run.eventChoices]);
  const routeNodeIds = useMemo(() => {
    if (!routePreview?.reachable) return new Set<string>();
    return new Set(routePreview.route.map((node) => node.id));
  }, [routePreview]);
  const routeEdgeKeys = useMemo(() => {
    const keys = new Set<string>();
    if (!selectedNode || selectedVisited || !routePreview?.reachable) return keys;
    const route = routePreview.route;
    if (route.length >= 2) {
      for (let i = 0; i < route.length - 1; i += 1) {
        keys.add(`${route[i].id}->${route[i + 1].id}`);
      }
    } else if (route.length === 1 && selectedAvailable) {
      // An available stop is its own one-stop route: highlight the step into it
      // and its outgoing branches so the route start reads clearly on the map.
      if (lastCompletedId) keys.add(`${lastCompletedId}->${selectedNode.id}`);
      for (const nextId of selectedNode.next) keys.add(`${selectedNode.id}->${nextId}`);
    }
    return keys;
  }, [selectedNode, selectedVisited, selectedAvailable, routePreview, lastCompletedId]);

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

  /* The preview panel can shrink the map on phones. Keep the selected floor in view. */
  useLayoutEffect(() => {
    if (!selectedId) return;
    keepNodeInView(scrollRef.current, nodeRefs.current[selectedId]);
  }, [selectedId]);

  /* Keep the selected floor in view if the map viewport changes size (for example,
     when a phone browser bar shows or hides, or the screen rotates). */
  useEffect(() => {
    const container = scrollRef.current;
    if (!container || !selectedId || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      keepNodeInView(container, nodeRefs.current[selectedId]);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [selectedId]);

  const edges = useMemo(() => {
    const list: Array<{
      key: string;
      d: string;
      status: 'visited' | 'open' | 'future';
      onRoute: boolean;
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
        const key = `${node.id}->${nextId}`;
        list.push({ key, d, status, onRoute: routeEdgeKeys.has(key) });
      }
    }
    return list;
  }, [run.map.nodes, pathIndex, lastCompletedId, availableIds, routeEdgeKeys]);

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
  const summitModifier = getRunSummitModifier(run);
  const totalFloor = getTotalFloorNumber(run);
  const route = routePreview?.reachable ? routePreview.route : [];
  const routeSummary = route
    .map((node) => `${getNodeLabel(node.type)} (Floor ${Math.min(ACT_ROWS + 1, node.row + 1)})`)
    .join(' → ');
  const routeStartId = routePreview?.reachable ? routePreview.startAvailable?.id ?? null : null;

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
                  <path
                    key={edge.key}
                    d={edge.d}
                    className={`map-edge map-edge--${edge.status} ${edge.onRoute ? 'map-edge--route' : ''}`}
                    data-route={edge.onRoute ? 'true' : undefined}
                  />
                ))}
              </svg>

              {allNodesChronological.map((node) => {
                const isAvailable = availableIds.has(node.id);
                const isVisited = node.id in pathIndex;
                const isSelected = selectedId === node.id;
                const isLast = node.id === lastCompletedId;
                const isBoss = node.type === 'boss';
                const stateClass = isVisited ? 'is-visited' : isAvailable ? 'is-available' : 'is-future';
                const isOnRoute = routeNodeIds.has(node.id);
                const isRouteStart = isOnRoute && routeStartId === node.id;
                const isRouteTarget = isOnRoute && selectedFuture && selectedNode?.id === node.id;
                const left = `${(nodeX(node) / VB_W) * 100}%`;
                const top = `${(nodeY(node.row) / VB_H) * 100}%`;
                const stateText = isVisited
                  ? 'cleared'
                  : isAvailable
                    ? 'available next stop'
                    : isRouteTarget
                      ? routePreview?.reachable
                        ? 'future stop, reachable on the preview route'
                        : 'future stop, no route from your next stops'
                      : 'future stop';
                return (
                  <button
                    key={node.id}
                    ref={(el) => {
                      nodeRefs.current[node.id] = el;
                    }}
                    type="button"
                    className={`map-node map-node--${node.type} ${stateClass} ${isSelected ? 'is-selected' : ''} ${isLast ? 'is-current' : ''} ${isOnRoute ? 'is-route' : ''} ${isRouteStart ? 'is-route-start' : ''} ${isRouteTarget ? 'is-route-target' : ''} ${isBoss ? 'map-node--boss' : ''}`}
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
              <i className="legend-dot legend-dot--gatekeeper" /> Gatekeeper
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
            <span>
              <i className="legend-dot legend-dot--landmark" /> Landmark
            </span>
            {isSummit ? (
              <span>
                <i className="legend-dot legend-dot--cache" /> Cache
              </span>
            ) : null}
          </div>
        </div>

        <aside className="map-aside">
          {isSummit && summitModifier ? (
            <section className="summit-modifier" aria-label="Summit twist">
              <span className="summit-modifier__kicker">
                <Sparkles size={12} aria-hidden="true" /> Summit {summitLeg} twist
              </span>
              <strong className="summit-modifier__name">{summitModifier.name}</strong>
              <p className="summit-modifier__desc">{summitModifier.description}</p>
            </section>
          ) : null}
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
                    : getNodeHint(selectedNode.type)
                : 'Select a node to scout it before entering. Glowing stops can be entered now.'}
            </p>
            {selectedNode?.type === 'elite' && !nodePreview ? (
              <p className="map-stop__extra">Rewards: extra gold, a held item, and a rarer card choice.</p>
            ) : null}
            {selectedNode?.type === 'gatekeeper' && !nodePreview ? (
              <p className="map-stop__extra">Rewards: extra gold, a rarer card choice, and a choice of three held items.</p>
            ) : null}
            {selectedNode?.type === 'shop' && !nodePreview ? (
              <p className="map-stop__extra">Stock is fixed for this stop. Card removal is limited to once per shop.</p>
            ) : null}
            {nodePreview ? (
              <section className="map-intel" data-node-type={nodePreview.type} aria-label="Node preview">
                <div className="map-intel__head">
                  <h3 className="map-intel__heading">{nodePreview.heading}</h3>
                  <span className="map-intel__count">Before you enter</span>
                </div>
                <p className="map-intel__summary">{nodePreview.summary}</p>
                {nodePreview.elements.length > 0 ? (
                  <div className="map-intel__section">
                    <span className="map-intel__label">Elements here</span>
                    <div className="map-intel__elements">
                      {nodePreview.elements.map((element) => (
                        <span
                          key={element}
                          className={`map-intel__element map-intel__element--${element}`}
                        >
                          <i className="map-intel__dot" aria-hidden="true" />
                          {ELEMENT_INFO[element].label}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
                {nodePreview.encounters.length > 0 ? (
                  <div className="map-intel__section">
                    <span className="map-intel__label">
                      {nodePreview.type === 'wild'
                        ? 'Likely wildkin'
                        : nodePreview.type === 'elite'
                          ? 'Possible opponents'
                          : nodePreview.type === 'gatekeeper'
                            ? 'Gatekeeper'
                            : 'Warden'}
                    </span>
                    <ul className="map-intel__encounters">
                      {nodePreview.encounters.map((encounter) => (
                        <li
                          key={encounter.speciesId}
                          className={`map-intel__enc map-intel__enc--${encounter.role}`}
                        >
                          {encounter.name}
                          <small>{ELEMENT_INFO[encounter.element].label}</small>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {nodePreview.notes.length > 0 ? (
                  <ul className="map-intel__notes">
                    {nodePreview.notes.map((note) => {
                      const kind = note.startsWith('Weak to')
                        ? 'warn'
                        : note.startsWith('Your party resists')
                          ? 'good'
                          : 'info';
                      return (
                        <li key={note} className={`map-intel__note map-intel__note--${kind}`}>
                          {kind === 'warn' ? (
                            <AlertTriangle size={13} aria-hidden="true" />
                          ) : kind === 'good' ? (
                            <ShieldCheck size={13} aria-hidden="true" />
                          ) : (
                            <Info size={13} aria-hidden="true" />
                          )}
                          <span>{note}</span>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
                {nodePreview.rewards.map((reward) => (
                  <p key={reward} className="map-intel__rewards">
                    {reward}
                  </p>
                ))}
              </section>
            ) : null}
            {selectedFuture && selectedNode ? (
              routePreview?.reachable && route.length > 0 ? (
                <div
                  className="map-route"
                  role="status"
                  aria-live="polite"
                  aria-label={`Route from your next stop: ${routeSummary}`}
                >
                  <span className="map-route__label">
                    <MapPin size={12} aria-hidden="true" /> Route from your next stop
                  </span>
                  <p className="map-route__path">{routeSummary}</p>
                  <p className="map-route__note">
                    Preview only. You can travel this route once you reach a glowing stop on it.
                  </p>
                </div>
              ) : (
                <p className="map-route map-route--none" role="status" aria-live="polite">
                  <MapPin size={12} aria-hidden="true" /> No route from your next stops to this stop.
                </p>
              )
            ) : selectedAvailable ? (
              <div className="map-route map-route--next" role="status" aria-live="polite">
                <span className="map-route__label">
                  <MapPin size={14} aria-hidden="true" /> Your next stop · route start
                </span>
                <p className="map-route__note">
                  Tap any future stop to preview a highlighted route from your next stops to it.
                </p>
              </div>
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
              ) : selectedNode && selectedVisited ? (
                'Stop cleared'
              ) : selectedNode ? (
                'Pick a glowing stop to travel'
              ) : (
                'Select a glowing node'
              )}
            </button>
          </div>

          {storyLeads.length > 0 ? (
            <section className="map-leads" aria-label="Active story leads">
              <div className="map-leads__head">
                <span className="map-leads__kicker">
                  <Compass size={12} aria-hidden="true" /> Active story leads
                </span>
                <span className="map-leads__count">
                  {storyLeads.length} {storyLeads.length === 1 ? 'lead' : 'leads'}
                </span>
              </div>
              <ul className="map-leads__list">
                {storyLeads.map((lead) => (
                  <li key={lead.chainId} className="map-lead">
                    <div className="map-lead__top">
                      <strong>{lead.chainTitle}</strong>
                      <span>
                        Step {lead.nextStep} of {lead.totalSteps}
                      </span>
                    </div>
                    <p className="map-lead__next">{lead.nextTitle}</p>
                    <p className="map-lead__hint">{lead.leadHint}</p>
                  </li>
                ))}
              </ul>
              <p className="map-leads__note">Visit an event stop to continue a lead.</p>
            </section>
          ) : null}

          {activeRequest && requestDef ? (
            <div className="map-request" aria-label="Wildkin request">
              <div className="map-request__head">
                <span className="map-request__kicker">
                  <Sparkles size={12} aria-hidden="true" /> Wildkin request · {getRequestOwnerName(requestDef)}
                </span>
                <span className="map-request__progress">{getRequestProgressText(activeRequest)}</span>
              </div>
              <p className="map-request__title">{requestDef.title}</p>
              <p className="map-request__desc">{requestDef.description} Win the battle to claim it.</p>
              <p className="map-request__reward">Reward: {requestDef.rewardLabel}</p>
            </div>
          ) : null}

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
