import { getFloorNumber } from '../game/map';
import type { RunState } from '../game/types';
import { Modal } from './Modal';
import { PartyPanel } from './PartyViews';

export interface BagModalProps {
  run: RunState;
  onClose: () => void;
}

export function BagModal({ run, onClose }: BagModalProps) {
  return (
    <Modal title="Party & held items" onClose={onClose} narrow>
      <div className="bag-stats">
        <div>
          <span>Floor</span>
          <strong>{getFloorNumber(run)}</strong>
        </div>
        <div>
          <span>Battles won</span>
          <strong>{run.battlesWon}</strong>
        </div>
        <div>
          <span>Wildkin caught</span>
          <strong>{run.totalCaught}</strong>
        </div>
        <div>
          <span>Gold earned</span>
          <strong>{run.goldEarned}</strong>
        </div>
      </div>
      <PartyPanel run={run} />
    </Modal>
  );
}

export default BagModal;
