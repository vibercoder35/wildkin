export interface HpBarProps {
  value: number;
  max: number;
  enemy?: boolean;
  showText?: boolean;
  className?: string;
}

export function HpBar({ value, max, enemy = false, showText = true, className = '' }: HpBarProps) {
  const safeMax = Math.max(1, max);
  const clamped = Math.max(0, Math.min(safeMax, value));
  const pct = Math.max(0, Math.min(100, (clamped / safeMax) * 100));
  let tone = '';
  if (enemy) tone = 'hp-bar__fill--enemy';
  else if (pct <= 30) tone = 'hp-bar__fill--danger';
  else if (pct <= 55) tone = 'hp-bar__fill--warn';

  return (
    <div
      className={`hp-bar ${className}`}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={clamped}
      aria-label={`${clamped} of ${safeMax} HP`}
    >
      <div className={`hp-bar__fill ${tone}`} style={{ width: `${pct}%` }} />
      {showText ? (
        <span className="hp-bar__text">
          {clamped} / {safeMax} HP
        </span>
      ) : null}
    </div>
  );
}

export default HpBar;
