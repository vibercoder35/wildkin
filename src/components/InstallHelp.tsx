import { Download, PlusSquare, Share, Smartphone } from 'lucide-react';
import { isIos, isStandalone } from '../pwa';
import { Modal } from './Modal';

export interface InstallHelpProps {
  onClose: () => void;
  /** Optional overrides used by tests or callers that already know the state. */
  ios?: boolean;
  standalone?: boolean;
}

/** Install steps for browsers that do not show a native install prompt. */
export function InstallHelp({ onClose, ios = isIos(), standalone = isStandalone() }: InstallHelpProps) {
  return (
    <Modal title="Install Wildkin" onClose={onClose} narrow className="install-help-modal">
      <div className="install-help">
        {standalone ? (
          <div className="install-help__done">
            <span className="install-help__badge">
              <Download size={16} aria-hidden="true" /> Installed
            </span>
            <p>Wildkin is already installed and runs in its own offline window.</p>
          </div>
        ) : (
          <p className="install-help__intro">
            Install Wildkin to open it from your home screen or desktop and play offline. Your saves stay in this browser.
          </p>
        )}

        <section className={`install-help__platform ${ios ? 'is-primary' : ''}`}>
          <h3>
            <Smartphone size={17} aria-hidden="true" /> iPhone &amp; iPad (Safari)
          </h3>
          <ol>
            <li>
              <span className="install-help__step-icon">
                <Share size={15} aria-hidden="true" />
              </span>
              Tap the <strong>Share</strong> button in Safari (the box with an arrow).
            </li>
            <li>
              <span className="install-help__step-icon">
                <PlusSquare size={15} aria-hidden="true" />
              </span>
              Scroll down and tap <strong>Add to Home Screen</strong>.
            </li>
            <li>
              <span className="install-help__step-icon">
                <Download size={15} aria-hidden="true" />
              </span>
              Tap <strong>Add</strong>. The Wildkin icon appears on your home screen.
            </li>
          </ol>
          <p className="install-help__note">On iPhone and iPad, install works from Safari. Other browsers may not show Add to Home Screen.</p>
        </section>

        <section className={`install-help__platform ${!ios ? 'is-primary' : ''}`}>
          <h3>
            <Download size={17} aria-hidden="true" /> Android &amp; desktop
          </h3>
          <ul>
            <li>
              <strong>Chrome / Edge on Android:</strong> open the browser menu (three dots) and tap <strong>Install app</strong> or{' '}
              <strong>Add to Home screen</strong>.
            </li>
            <li>
              <strong>Chrome / Edge on desktop:</strong> click the install icon in the address bar, or open the browser menu
              and choose <strong>Install Wildkin</strong>.
            </li>
            <li>
              <strong>Safari on Mac:</strong> choose <strong>File → Add to Dock</strong> (macOS Sonoma or later).
            </li>
          </ul>
        </section>

        <p className="install-help__note">
          An installed app can use separate storage from the browser. Use <strong>Back up &amp; restore</strong> to move saves
          between the browser and the installed app.
        </p>
      </div>
    </Modal>
  );
}

export default InstallHelp;
