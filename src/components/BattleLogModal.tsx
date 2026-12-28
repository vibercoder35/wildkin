import { useState } from 'react';
import { Flame, Heart, ScrollText, Shield, Sparkles, Swords } from 'lucide-react';
import type { BattleLogEntry, BattleLogKind } from '../game/types';
import { Modal } from './Modal';

export interface BattleLogModalProps {
  log?: BattleLogEntry[];
  onClose: () => void;
}

const KIND_META: Record<BattleLogKind, { label: string; icon: typeof Swords }> = {
  card: { label: 'Card', icon: Sparkles },
  enemy: { label: 'Enemy', icon: Swords },
  damage: { label: 'Damage', icon: Flame },
  block: { label: 'Block', icon: Shield },
  heal: { label: 'Heal', icon: Heart },
  status: { label: 'Status', icon: Sparkles },
  switch: { label: 'Switch', icon: ScrollText },
  system: { label: 'Info', icon: ScrollText },
};

/** Turn-by-turn combat log. Damage entries expand to show how the number was worked out. */
export function BattleLogModal({ log, onClose }: BattleLogModalProps) {
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set());
  const entries = [...(log ?? [])].reverse();

  const toggle = (id: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <Modal title="Battle log" onClose={onClose} className="modal-panel--battle-log">
      <div className="battle-log">
        <p className="battle-log__lede">
          Newest actions first. Tap a damage line to see how it was worked out.
        </p>
        {entries.length === 0 ? (
          <p className="battle-log__empty">No actions logged yet. Play a card or end your turn.</p>
        ) : (
          <ol className="battle-log__list">
            {entries.map((entry) => {
              const meta = KIND_META[entry.kind] ?? KIND_META.system;
              const Icon = meta.icon;
              const isOpen = expanded.has(entry.id);
              const detailId = `battle-log-detail-${entry.id}`;
              return (
                <li
                  key={entry.id}
                  className={`battle-log-entry battle-log-entry--${entry.kind}`}
                  data-kind={entry.kind}
                  data-has-detail={entry.detail ? 'true' : undefined}
                >
                  <span className="battle-log-entry__turn">Turn {entry.turn}</span>
                  <span className="battle-log-entry__icon" aria-hidden="true">
                    <Icon size={15} />
                  </span>
                  <div className="battle-log-entry__body">
                    <span className="battle-log-entry__kind">{meta.label}</span>
                    {entry.detail ? (
                      <button
                        type="button"
                        className="battle-log-entry__toggle"
                        aria-expanded={isOpen}
                        aria-controls={isOpen ? detailId : undefined}
                        onClick={() => toggle(entry.id)}
                      >
                        <span>{entry.text}</span>
                        <span className="battle-log-entry__chevron" aria-hidden="true">
                          {isOpen ? '−' : '+'}
                        </span>
                      </button>
                    ) : (
                      <span className="battle-log-entry__text">{entry.text}</span>
                    )}
                    {entry.detail && isOpen ? (
                      <p className="battle-log-detail" id={detailId}>
                        {entry.detail}
                      </p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </Modal>
  );
}

export default BattleLogModal;
