import { useMemo } from 'react';
import { getCardDef, getCardStats } from '../game/rules';
import type { RunState } from '../game/types';
import { CardView } from './CardView';
import { Modal } from './Modal';

export interface DeckModalProps {
  run: RunState;
  onClose: () => void;
}

export function DeckModal({ run, onClose }: DeckModalProps) {
  const sorted = useMemo(() => {
    return [...run.deck].sort((a, b) => {
      const da = getCardDef(a.cardId);
      const db = getCardDef(b.cardId);
      const ca = getCardStats(da, a.upgraded).cost;
      const cb = getCardStats(db, b.upgraded).cost;
      if (ca !== cb) return ca - cb;
      return da.name.localeCompare(db.name);
    });
  }, [run.deck]);

  return (
    <Modal title={`Your deck · ${run.deck.length} cards`} onClose={onClose}>
      <p className="modal-lede">
        Every card here is shuffled into your draw pile at the start of each battle. Capturing a wildkin adds its four
        signature cards. Rest sites and mystery events can upgrade cards.
      </p>
      <div className="card-grid">
        {sorted.map((inst) => (
          <div key={inst.uid} className="card-grid__item">
            <CardView cardId={inst.cardId} upgraded={inst.upgraded} />
          </div>
        ))}
      </div>
    </Modal>
  );
}

export default DeckModal;
