import type { GameActions } from '../game/useGame';
import type { RunState } from '../game/types';

export interface RunScreenProps {
  run: RunState;
  actions: GameActions;
  muted: boolean;
  onMute: () => void;
  onDeck: () => void;
  onBag: () => void;
  onMenu: () => void;
}
