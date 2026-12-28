import type { GameActions } from '../game/useGame';
import type { GameSettings, RunState } from '../game/types';

export interface RunScreenProps {
  run: RunState;
  /** Player comfort/audio settings (optional for older callers). */
  settings?: GameSettings;
  actions: GameActions;
  muted: boolean;
  onMute: () => void;
  onDeck: () => void;
  onBag: () => void;
  onMenu: () => void;
}
