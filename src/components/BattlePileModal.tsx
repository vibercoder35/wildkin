import { useMemo } from 'react';
import { Layers, RotateCcw, Sparkles } from 'lucide-react';
import { groupCardsForDisplay } from '../game/preview';
import type { CardInstance } from '../game/types';
import { CardView } from './CardView';
import { Modal } from './Modal';

export type BattlePileKind = 'draw' | 'discard' | 'exhaust';

export interface BattlePileModalProps {
  pile: BattlePileKind;
  cards: CardInstance[];
  onClose: () => void;
}

const PILE_META: Record<
  BattlePileKind,
  { title: string; note: string; empty: string; icon: typeof Layers }
> = {
  draw: {
    title: 'Draw pile',
    note: 'The draw pile is unordered here. Cards are grouped by name, cost, and upgrade — never by the order you will draw them.',
    empty: 'Your draw pile is empty. Played cards will reshuffle from the discard pile when you need to draw.',
    icon: Layers,
  },
  discard: {
    title: 'Discard pile',
    note: 'Discarded cards stay here until the draw pile runs out. Then they shuffle back into the draw pile.',
    empty: 'Your discard pile is empty.',
    icon: RotateCcw,
  },
  exhaust: {
    title: 'Exhaust pile',
    note: 'Exhausted cards are removed from your deck for the rest of this battle.',
    empty: 'No cards have been exhausted this battle.',
    icon: Sparkles,
  },
};

/** View one battle pile, grouped by identical card (same id + upgrade state). */
export function BattlePileModal({ pile, cards, onClose }: BattlePileModalProps) {
  const meta = PILE_META[pile];
  const groups = useMemo(() => groupCardsForDisplay(cards), [cards]);
  const Icon = meta.icon;
  const total = cards.length;

  return (
    <Modal
      title={`${meta.title} · ${total} card${total === 1 ? '' : 's'}`}
      onClose={onClose}
      className="modal-panel--pile"
    >
      <div className="pile-view" data-pile={pile}>
        <p className="pile-view__note">
          <Icon size={15} aria-hidden="true" />
          <span>{meta.note}</span>
        </p>
        {pile === 'draw' ? (
          <p className="pile-view__order" role="note">
            Draw order hidden · shown in a fixed reference order
          </p>
        ) : null}

        {groups.length === 0 ? (
          <p className="pile-view__empty">{meta.empty}</p>
        ) : (
          <div className="pile-grid">
            {groups.map((group) => (
              <article key={group.key} className="pile-group" data-card-id={group.cardId} data-upgraded={group.upgraded}>
                <div className="pile-group__card">
                  <CardView cardId={group.cardId} upgraded={group.upgraded} upgradePath={group.upgradePath} />
                </div>
                <div className="pile-group__meta">
                  <span className="pile-group__count" aria-label={`${group.count} cop${group.count === 1 ? 'y' : 'ies'}`}>
                    ×{group.count}
                  </span>
                  {group.upgraded ? (
                    <span className="pile-group__upgraded">
                      {group.upgradePath === 'b' ? 'Upgraded · Alt' : 'Upgraded'}
                    </span>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}

export default BattlePileModal;
