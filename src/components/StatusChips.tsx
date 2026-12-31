import { Dumbbell, Flame, HeartCrack, Shield, TrendingDown } from 'lucide-react';
import type { CombatantStatus } from '../game/types';
import { KEYWORD_TIPS } from './KeywordText';
import { Tip } from './Tip';

export interface StatusChipsProps {
  status: CombatantStatus;
  className?: string;
}

interface ChipDef {
  key: keyof CombatantStatus;
  word: string;
  /** Short visible letters so the chip does not rely on color or icon memory. */
  abbr: string;
  icon: typeof Shield;
  tone: string;
  label: string;
}

const CHIPS: ChipDef[] = [
  { key: 'block', word: 'Block', abbr: 'BLK', icon: Shield, tone: 'block', label: 'Block' },
  { key: 'burn', word: 'Burn', abbr: 'BRN', icon: Flame, tone: 'burn', label: 'Burn' },
  { key: 'weak', word: 'Weak', abbr: 'WEA', icon: TrendingDown, tone: 'weak', label: 'Weak' },
  { key: 'vulnerable', word: 'Vulnerable', abbr: 'VUL', icon: HeartCrack, tone: 'vulnerable', label: 'Vulnerable' },
  { key: 'strength', word: 'Strength', abbr: 'STR', icon: Dumbbell, tone: 'strength', label: 'Strength' },
];

/** Compact, tappable status badges. Each badge explains its keyword on hover or tap. */
export function StatusChips({ status, className = '' }: StatusChipsProps) {
  const active = CHIPS.filter((chip) => (status[chip.key] ?? 0) > 0);
  if (active.length === 0) return null;
  return (
    <div className={`status-row ${className}`} role="group" aria-label="Active statuses">
      {active.map((chip) => {
        const Icon = chip.icon;
        const value = status[chip.key];
        return (
          <Tip
            key={chip.key}
            tip={
              <>
                <strong>{chip.label} {value}.</strong> {KEYWORD_TIPS[chip.word]}
              </>
            }
            label={`${chip.label} ${value}. Show explanation`}
            triggerClassName={`status-chip status-chip--${chip.tone}`}
            align="left"
          >
            <Icon size={13} strokeWidth={2.6} aria-hidden="true" />
            <span className="status-chip__abbr" aria-hidden="true">
              {chip.abbr}
            </span>
            <span className="status-chip__value">{value}</span>
          </Tip>
        );
      })}
    </div>
  );
}

export default StatusChips;
