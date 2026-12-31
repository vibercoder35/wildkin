import { RECAP_KIND_LABELS } from '../game/runRecap';
import type { RunRecapTurn } from '../game/types';

export interface RecapTimelineProps {
  turns: RunRecapTurn[];
}

/** Grouped, oldest-first battle log turns with optional expandable damage math. */
export function RecapTimeline({ turns }: RecapTimelineProps) {
  if (turns.length === 0) return null;
  return (
    <ol className="recap-timeline">
      {turns.map((turn) => (
        <li key={turn.turn} className="recap-timeline__turn">
          <h4 className="recap-timeline__turn-heading">Turn {turn.turn}</h4>
          <ul className="recap-timeline__entries">
            {turn.entries.map((item, index) => (
              <li key={`${turn.turn}-${index}`} className={`recap-timeline__entry recap-timeline__entry--${item.kind}`}>
                <span className="recap-timeline__kind">{RECAP_KIND_LABELS[item.kind]}</span>
                <div className="recap-timeline__body">
                  <p>{item.text}</p>
                  {item.detail ? (
                    <details className="recap-timeline__detail">
                      <summary>Show math</summary>
                      <p>{item.detail}</p>
                    </details>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

export default RecapTimeline;
