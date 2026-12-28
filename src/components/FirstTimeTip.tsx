import {
  ArrowLeftRight,
  Crown,
  Flame,
  Lightbulb,
  Shield,
  ShoppingBag,
  Sparkles,
  Trophy,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import type { GameTip, TipIcon } from '../game/tips';
import '../styles/followup-tips.css';

const TIP_ICONS: Record<TipIcon, LucideIcon> = {
  flame: Flame,
  wind: Wind,
  shield: Shield,
  swap: ArrowLeftRight,
  bag: ShoppingBag,
  trophy: Trophy,
  crown: Crown,
  sparkles: Sparkles,
};

export interface FirstTimeTipProps {
  tip: GameTip;
  onGotIt: () => void;
  onDisable: () => void;
}

/** Small contextual tip that explains a rule the first time it appears. */
export function FirstTimeTip({ tip, onGotIt, onDisable }: FirstTimeTipProps) {
  const Icon = TIP_ICONS[tip.icon] ?? Lightbulb;
  return (
    <aside className="first-tip" data-tip-id={tip.id} role="note" aria-label={`Tip: ${tip.title}`}>
      <span className="first-tip__icon" aria-hidden="true">
        <Icon size={18} strokeWidth={2.3} />
      </span>
      <div className="first-tip__body">
        <strong className="first-tip__title">{tip.title}</strong>
        <p className="first-tip__text">{tip.body}</p>
        <div className="first-tip__actions">
          <button type="button" className="first-tip__got first-tip-got" onClick={onGotIt}>
            Got it
          </button>
          <button type="button" className="first-tip__disable first-tip-disable" onClick={onDisable}>
            Turn off tips
          </button>
        </div>
      </div>
    </aside>
  );
}

export default FirstTimeTip;
