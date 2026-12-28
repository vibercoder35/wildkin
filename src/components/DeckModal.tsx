import type { RunState } from '../game/types';
import { DeckBrowser } from './DeckBrowser';
import { Modal } from './Modal';

export interface DeckModalProps {
  run: RunState;
  onClose: () => void;
}

export function DeckModal({ run, onClose }: DeckModalProps) {
  return (
    <Modal title={`Your deck · ${run.deck.length} cards`} onClose={onClose} className="modal-panel--deck">
      <p className="modal-lede">
        Every card here is shuffled into your draw pile at the start of each battle. Identical copies are grouped by
        upgrade path. Use the filters to find a card, or preview the classic upgrade without changing your deck.
      </p>
      <DeckBrowser deck={run.deck} />
    </Modal>
  );
}

export default DeckModal;
