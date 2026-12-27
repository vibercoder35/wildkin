import type { CSSProperties } from 'react';
import { CardArt } from '../art/CardArt';
import { ElementIcon } from '../art/ElementIcon';
import { getCardDef, getCardStats, ELEMENT_INFO } from '../game/rules';
import type { CardType, Rarity } from '../game/types';
import { KeywordText } from './KeywordText';

const TYPE_LABEL: Record<CardType, string> = {
  attack: 'Attack',
  skill: 'Skill',
  power: 'Power',
  capture: 'Capture',
};

const RARITY_LABEL: Record<Rarity, string> = {
  starter: 'Signature',
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  special: 'Special',
};

export interface CardViewProps {
  cardId: string;
  upgraded?: boolean;
  /** False when the card cannot currently be played (shown dimmed / red cost). */
  playable?: boolean;
  /** Capture cards glow when the enemy is below 30% HP. */
  catchReady?: boolean;
  /** True when the card sits inside a button, so keyword triggers stay non-focusable. */
  keywordsInButton?: boolean;
  className?: string;
}

/** Pure presentational card. Width is fluid; type, art and text scale with container queries. */
export function CardView({
  cardId,
  upgraded = false,
  playable = true,
  catchReady = false,
  keywordsInButton = false,
  className = '',
}: CardViewProps) {
  const def = getCardDef(cardId);
  const stats = getCardStats(def, upgraded);
  const info = ELEMENT_INFO[def.element];
  const style = {
    '--el-color': info.color,
    '--el-soft': info.soft,
    '--el-deep': info.deep,
  } as CSSProperties;

  const classes = [
    'wk-card',
    upgraded ? 'is-upgraded' : '',
    playable ? '' : 'is-unaffordable',
    catchReady ? 'is-catch-ready' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} style={style} data-card-id={def.id}>
      <div className="wk-card__inner">
        <div className="wk-card__head">
          <div className="wk-card__cost" aria-label={`Costs ${stats.cost} Energy`}>
            {stats.cost}
          </div>
          <div className="wk-card__name">{stats.name}</div>
          <ElementIcon element={def.element} className="wk-card__el" />
        </div>
        <div className="wk-card__art">
          <CardArt art={def.art} element={def.element} />
          <span className={`wk-card__type wk-card__type--${def.type}`}>{TYPE_LABEL[def.type]}</span>
        </div>
        <div className="wk-card__body">
          <p className="wk-card__text">
            <KeywordText text={stats.text} interactive={!keywordsInButton} />
          </p>
          {def.flavor ? <p className="wk-card__flavor">{def.flavor}</p> : null}
        </div>
        <div className="wk-card__foot">
          <span className="wk-card__rarity">
            <span className="wk-card__rarity-dot" />
            {RARITY_LABEL[def.rarity]}
          </span>
          <span className="wk-card__stamp">{upgraded ? 'Upgraded' : info.label}</span>
        </div>
      </div>
    </div>
  );
}

export default CardView;
