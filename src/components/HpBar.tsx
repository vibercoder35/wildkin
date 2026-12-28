export interface HpBarMark {
  /** Position on the bar, 0–100. */
  percent: number;
  /** Short visible label, e.g. "Catch 30%". */
  label: string;
  /** Longer explanation for assistive tech. */
  description?: string;
  tone?: 'catch' | 'enrage';
}

export interface HpBarProps {
  value: number;
  max: number;
  enemy?: boolean;
  showText?: boolean;
  className?: string;
  /** Threshold lines drawn on top of the bar (e.g. catch line or boss enrage). */
  marks?: HpBarMark[];
}

export function HpBar({ value, max, enemy = false, showText = true, className = '', marks = [] }: HpBarProps) {
  const safeMax = Math.max(1, max);
  const clamped = Math.max(0, Math.min(safeMax, value));
  const pct = Math.max(0, Math.min(100, (clamped / safeMax) * 100));
  let tone = '';
  if (enemy) tone = 'hp-bar__fill--enemy';
  else if (pct <= 30) tone = 'hp-bar__fill--danger';
  else if (pct <= 55) tone = 'hp-bar__fill--warn';

  const markNotes = marks
    .map((mark) => {
      const position = `${Math.max(0, Math.min(100, mark.percent))}%`;
      const description = mark.description ? ` ${mark.description}` : '';
      return ` ${mark.label} at ${position}${description}`;
    })
    .join('');

  return (
    <div
      className={`hp-bar ${marks.length > 0 ? 'hp-bar--marked' : ''} ${className}`.trim()}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={clamped}
      aria-label={`${clamped} of ${safeMax} HP${markNotes ? `.${markNotes}` : ''}`}
    >
      <div className={`hp-bar__fill ${tone}`} style={{ width: `${pct}%` }} />
      {marks.map((mark) => {
        const left = `${Math.max(0, Math.min(100, mark.percent))}%`;
        const markTone = mark.tone ?? 'catch';
        return (
          <span
            key={`${markTone}-${mark.percent}-${mark.label}`}
            className={`hp-bar__mark hp-bar__mark--${markTone}`}
            style={{ left }}
            aria-hidden="true"
            data-mark-percent={mark.percent}
          >
            <span className="hp-bar__mark-line" />
            {showText ? <span className="hp-bar__mark-label">{mark.label}</span> : null}
          </span>
        );
      })}
      {showText ? (
        <span className="hp-bar__text">
          {clamped} / {safeMax} HP
        </span>
      ) : null}
    </div>
  );
}

export default HpBar;
