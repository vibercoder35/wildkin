import { Gauge, Lightbulb, Type, Volume2, VolumeX, Wind } from 'lucide-react';
import type { BattleSpeed, GameSettings } from '../game/types';
import { Modal } from './Modal';
import '../styles/settings.css';

export interface SettingsModalProps {
  settings: GameSettings;
  onChange: (partial: Partial<GameSettings>) => void;
  onClose: () => void;
}

const SPEED_OPTIONS: Array<{ id: BattleSpeed; label: string; hint: string }> = [
  { id: 'normal', label: 'Normal', hint: 'Full effects' },
  { id: 'fast', label: 'Fast', hint: 'Half waits' },
  { id: 'instant', label: 'Instant', hint: 'No waits' },
];

/** Comfort and audio settings dialog. Used from the title screen and the in-run menu. */
export function SettingsModal({ settings, onChange, onClose }: SettingsModalProps) {
  const volumePct = Math.round(Math.max(0, Math.min(1, settings.volume)) * 100);
  const muted = volumePct <= 0;
  const tipsEnabled = settings.tipsEnabled !== false;

  return (
    <Modal title="Settings" onClose={onClose} narrow className="modal-panel--settings">
      <div className="settings-panel">
        <p className="settings-panel__lede">
          Tune how battles feel and how fast they play. Settings save on this device.
        </p>

        <div className="settings-row">
          <div className="settings-row__head">
            <span className="settings-row__icon" aria-hidden="true">
              <Gauge size={17} />
            </span>
            <p className="settings-row__label">
              <strong>Battle speed</strong>
              <small>Controls enemy turn and effect timing.</small>
            </p>
          </div>
          <div className="settings-seg" role="group" aria-label="Battle speed">
            {SPEED_OPTIONS.map((option) => {
              const active = settings.battleSpeed === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  className={`settings-seg__btn ${active ? 'is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => onChange({ battleSpeed: option.id })}
                >
                  <strong>{option.label}</strong>
                  <small>{option.hint}</small>
                </button>
              );
            })}
          </div>
        </div>

        <div className="settings-row">
          <div className="settings-row__head">
            <span className="settings-row__icon" aria-hidden="true">
              <Type size={17} />
            </span>
            <p className="settings-row__label" id="setting-large-text-label">
              <strong>Larger text</strong>
              <small>Increase text size across cards and screens.</small>
            </p>
            <button
              type="button"
              className="settings-toggle"
              role="switch"
              aria-checked={settings.largeText}
              aria-labelledby="setting-large-text-label"
              onClick={() => onChange({ largeText: !settings.largeText })}
            />
          </div>
        </div>

        <div className="settings-row">
          <div className="settings-row__head">
            <span className="settings-row__icon" aria-hidden="true">
              <Wind size={17} />
            </span>
            <p className="settings-row__label" id="setting-reduced-motion-label">
              <strong>Reduce motion</strong>
              <small>Turn off shakes, float text and most animations.</small>
            </p>
            <button
              type="button"
              className="settings-toggle"
              role="switch"
              aria-checked={settings.reducedMotion}
              aria-labelledby="setting-reduced-motion-label"
              onClick={() => onChange({ reducedMotion: !settings.reducedMotion })}
            />
          </div>
        </div>

        <div className="settings-row">
          <div className="settings-row__head">
            <span className="settings-row__icon" aria-hidden="true">
              <Lightbulb size={17} />
            </span>
            <p className="settings-row__label" id="setting-tips-label">
              <strong>Helpful tips</strong>
              <small>Show short first-time tips during runs.</small>
            </p>
            <button
              type="button"
              className="settings-toggle"
              role="switch"
              aria-checked={tipsEnabled}
              aria-labelledby="setting-tips-label"
              onClick={() => onChange({ tipsEnabled: !tipsEnabled })}
            />
          </div>
        </div>

        <div className="settings-row">
          <div className="settings-row__head">
            <span className="settings-row__icon" aria-hidden="true">
              {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
            </span>
            <p className="settings-row__label" id="setting-volume-label">
              <strong>Sound volume</strong>
              <small>{muted ? 'Muted. Slide up to hear sound effects.' : 'Set the loudness of sound effects.'}</small>
            </p>
          </div>
          <div className="settings-volume">
            <input
              className="settings-volume__slider"
              type="range"
              min={0}
              max={100}
              step={5}
              value={volumePct}
              aria-labelledby="setting-volume-label"
              aria-valuetext={`${volumePct} percent${muted ? ', muted' : ''}`}
              onChange={(event) => onChange({ volume: Number(event.target.value) / 100 })}
            />
            <span className="settings-volume__value">{muted ? 'Off' : `${volumePct}%`}</span>
            <button
              type="button"
              className="settings-volume__mute"
              onClick={() => onChange({ volume: muted ? 0.75 : 0 })}
            >
              {muted ? 'Unmute' : 'Mute'}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export default SettingsModal;
