import { Contrast, Gauge, Lightbulb, Music2, Type, Volume2, VolumeX, Waves, Wind } from 'lucide-react';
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
  const musicEnabled = settings.musicEnabled !== false;
  const musicPct = Math.round(Math.max(0, Math.min(1, settings.musicVolume ?? 0.45)) * 100);
  const musicMuted = !musicEnabled || musicPct <= 0;

  const toggleMusicMute = () => {
    if (musicMuted) {
      onChange({ musicEnabled: true, musicVolume: musicPct <= 0 ? 0.45 : musicPct });
    } else {
      onChange({ musicVolume: 0 });
    }
  };

  return (
    <Modal title="Settings" onClose={onClose} narrow className="modal-panel--settings">
      <div className="settings-panel">
        <p className="settings-panel__lede">
          Tune how battles feel and how the game looks and sounds. Settings save on this device.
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
              <Contrast size={17} />
            </span>
            <p className="settings-row__label" id="setting-high-contrast-label">
              <strong>High contrast</strong>
              <small>Use stronger outlines and brighter text across screens.</small>
            </p>
            <button
              type="button"
              className="settings-toggle"
              role="switch"
              aria-checked={settings.highContrast === true}
              aria-labelledby="setting-high-contrast-label"
              onClick={() => onChange({ highContrast: !settings.highContrast })}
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

        <div className="settings-row">
          <div className="settings-row__head">
            <span className="settings-row__icon" aria-hidden="true">
              <Music2 size={17} />
            </span>
            <p className="settings-row__label" id="setting-music-label">
              <strong>Music</strong>
              <small>Play a quiet score that changes with the scene.</small>
            </p>
            <button
              type="button"
              className="settings-toggle"
              role="switch"
              aria-checked={musicEnabled}
              aria-labelledby="setting-music-label"
              onClick={() => onChange({ musicEnabled: !musicEnabled })}
            />
          </div>
        </div>

        <div className="settings-row">
          <div className="settings-row__head">
            <span className="settings-row__icon" aria-hidden="true">
              {musicMuted ? <VolumeX size={17} /> : <Waves size={17} />}
            </span>
            <p className="settings-row__label" id="setting-music-volume-label">
              <strong>Music volume</strong>
              <small>
                {!musicEnabled
                  ? 'Music is turned off. Turn Music on to hear the score.'
                  : musicPct <= 0
                    ? 'Muted. Slide up to hear the background score.'
                    : 'Set the loudness of the background score.'}
              </small>
            </p>
          </div>
          <div className="settings-volume">
            <input
              className="settings-volume__slider"
              type="range"
              min={0}
              max={100}
              step={5}
              value={musicPct}
              aria-labelledby="setting-music-volume-label"
              aria-valuetext={
                !musicEnabled ? 'music off' : musicPct <= 0 ? 'muted' : `${musicPct} percent`
              }
              onChange={(event) => onChange({ musicVolume: Number(event.target.value) / 100 })}
            />
            <span className="settings-volume__value">{musicMuted ? 'Off' : `${musicPct}%`}</span>
            <button
              type="button"
              className="settings-volume__mute"
              aria-label={musicMuted ? 'Unmute music' : 'Mute music'}
              onClick={toggleMusicMute}
            >
              {musicMuted ? 'Unmute' : 'Mute'}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export default SettingsModal;
