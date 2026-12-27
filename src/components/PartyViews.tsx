import { RelicArt } from '../art/RelicArt';
import { MonsterArt } from '../art/MonsterArt';
import { getMonsterDef, getRelicDef, ELEMENT_INFO } from '../game/rules';
import type { MonsterInstance, RunState } from '../game/types';
import { HpBar } from './HpBar';
import { Tip } from './Tip';

export interface PartyMemberRowProps {
  monster: MonsterInstance;
  badge?: string;
  compact?: boolean;
}

export function PartyMemberRow({ monster, badge, compact = false }: PartyMemberRowProps) {
  const def = getMonsterDef(monster.speciesId);
  const info = ELEMENT_INFO[def.element];
  const fainted = monster.hp <= 0;
  return (
    <div className={`party-row ${fainted ? 'is-fainted' : ''} ${compact ? 'party-row--compact' : ''}`}>
      <div className="party-row__art" style={{ background: `radial-gradient(circle at 50% 35%, ${info.soft}, ${info.color}55 70%, transparent 100%)` }}>
        <MonsterArt monsterId={def.id} />
      </div>
      <div className="party-row__body">
        <div className="party-row__top">
          <strong className="party-row__name">{def.name}</strong>
          {badge ? <span className="party-badge">{badge}</span> : null}
          <span className="party-row__el" style={{ color: info.color }}>
            {info.label}
          </span>
        </div>
        <HpBar value={monster.hp} max={monster.maxHp} />
        {!compact ? <span className="party-row__title">{def.title}</span> : null}
      </div>
    </div>
  );
}

export interface PartyPanelProps {
  run: RunState;
  compact?: boolean;
}

/** Party, reserve and relic summary. Reused in the map sidebar and the bag modal. */
export function PartyPanel({ run, compact = false }: PartyPanelProps) {
  return (
    <div className="party-panel">
      <div className="party-panel__section">
        <h3 className="panel-heading">
          Party <span>{run.party.length} / 3</span>
        </h3>
        <div className="party-panel__list">
          {run.party.map((m, index) => (
            <PartyMemberRow key={m.uid} monster={m} badge={index === 0 ? 'Lead' : 'Bench'} compact={compact} />
          ))}
        </div>
      </div>

      {run.reserve.length > 0 ? (
        <div className="party-panel__section">
          <h3 className="panel-heading">
            Reserve <span>{run.reserve.length}</span>
          </h3>
          <div className="reserve-list">
            {run.reserve.map((m) => {
              const def = getMonsterDef(m.speciesId);
              return (
                <div className="reserve-row" key={m.uid}>
                  <div className="reserve-row__art">
                    <MonsterArt monsterId={def.id} />
                  </div>
                  <div>
                    <strong>{def.name}</strong>
                    <span>
                      {ELEMENT_INFO[def.element].label} · {m.hp}/{m.maxHp} HP
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="party-panel__section">
        <h3 className="panel-heading">
          Held items <span>{run.relics.length}</span>
        </h3>
        {run.relics.length === 0 ? (
          <p className="empty-note">No held items yet. Elites drop them, and wandering shops sell them.</p>
        ) : (
          <ul className="relic-list">
            {run.relics.map((id) => {
              const relic = getRelicDef(id);
              return (
                <li key={id} className="relic-row">
                  <span className="relic-row__art">
                    <RelicArt relicId={id} />
                  </span>
                  <span className="relic-row__body">
                    <strong>{relic.name}</strong>
                    <span>{relic.description}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

export interface RelicBadgeProps {
  relicId: string;
  size?: number;
}

export function RelicBadge({ relicId, size = 46 }: RelicBadgeProps) {
  const relic = getRelicDef(relicId);
  return (
    <Tip tip={<><strong>{relic.name}.</strong> {relic.description}</>} label={`${relic.name}: ${relic.description}`} align="center">
      <span className="relic-badge" style={{ width: size, height: size }}>
        <RelicArt relicId={relicId} />
      </span>
    </Tip>
  );
}

export default PartyPanel;
