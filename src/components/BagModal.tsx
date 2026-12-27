import { getFloorNumber, getTotalFloorNumber } from '../game/map';
import type { RunState } from '../game/types';
import { Modal } from './Modal';
import { PartyPanel } from './PartyViews';

export interface BagModalProps {
  run: RunState;
  onClose: () => void;
}

export function BagModal({ run, onClose }: BagModalProps) {
  const summitLeg = run.summitLeg ?? 0;
  return (
    <Modal title="Party & held items" onClose={onClose} narrow>
      <div className="bag-stats">
        <div>
          <span>{summitLeg > 0 ? `Summit ${summitLeg} · Floor` : 'Floor'}</span>
          <strong>{summitLeg > 0 ? getTotalFloorNumber(run) : getFloorNumber(run)}</strong>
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
