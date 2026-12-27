import { Backpack, Coins, Layers, Menu as MenuIcon, Volume2, VolumeX } from 'lucide-react';
import { RelicArt } from '../art/RelicArt';
import { getCurrentNode, getFloorNumber, getNodeLabel } from '../game/map';
import { getRelicDef } from '../game/rules';
import type { RunState } from '../game/types';
import { ACT_ROWS } from '../game/types';

export interface RunHudProps {
  run: RunState;
  subtitle?: string;
  onDeck: () => void;
  onBag: () => void;
  onMenu: () => void;
  muted?: boolean;
  onMute?: () => void;
}

/** Compact persistent header for every in-run screen. */
export function RunHud({ run, subtitle, onDeck, onBag, onMenu, muted, onMute }: RunHudProps) {
  const floor = getFloorNumber(run);
  const summitLeg = run.summitLeg ?? 0;
  const node = getCurrentNode(run);
  const place = subtitle ?? (node ? getNodeLabel(node.type) : run.phase === 'map' ? 'Choose your path' : 'Expedition');
  const relicPreview = run.relics.slice(0, 4);

  return (
    <header className="run-hud">
      <div className="run-hud__brand">
        <div className="run-hud__mark" aria-hidden="true">
          W
        </div>
        <div className="run-hud__where">
          <span className="run-hud__floor">
            {summitLeg > 0 ? (
              <>
                Summit {summitLeg} <span style={{ opacity: 0.55, fontWeight: 500 }}>· Floor {floor}</span>
              </>
            ) : (
              <>
                Floor {floor} <span style={{ opacity: 0.55, fontWeight: 500 }}>/ {ACT_ROWS + 1}</span>
              </>
            )}
          </span>
          <span className="run-hud__sub">{place}</span>
        </div>
      </div>

      <div className="run-hud__spacer" />

      <div className="run-hud__chips">
        {relicPreview.length > 0 ? (
          <div className="hud-relics hide-sm" aria-label="Held items">
            {relicPreview.map((id) => (
              <span key={id} className="hud-relic" title={getRelicDef(id).name}>
                <RelicArt relicId={id} />
              </span>
            ))}
          </div>
        ) : null}
        <span className="hud-chip" aria-label={`${run.gold} gold`}>
          <Coins size={15} strokeWidth={2.5} aria-hidden="true" />
          {run.gold}
        </span>
      </div>

      <div className="run-hud__actions">
        <button type="button" className="hud-chip" onClick={onDeck} aria-label={`Open deck, ${run.deck.length} cards`} title="Deck">
          <Layers size={15} strokeWidth={2.5} aria-hidden="true" />
          <span className="hide-xs">Deck</span>
          {run.deck.length}
        </button>
        <button type="button" className="icon-btn icon-btn--sm" onClick={onBag} aria-label="Party and held items" title="Party & held items">
          <Backpack size={18} strokeWidth={2.2} aria-hidden="true" />
        </button>
        {onMute ? (
          <button
            type="button"
            className="icon-btn icon-btn--sm hide-xs"
            onClick={onMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            title={muted ? 'Unmute sound' : 'Mute sound'}
          >
            {muted ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
          </button>
        ) : null}
        <button type="button" className="icon-btn icon-btn--sm" onClick={onMenu} aria-label="Open menu" title="Menu">
          <MenuIcon size={19} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}

export default RunHud;
