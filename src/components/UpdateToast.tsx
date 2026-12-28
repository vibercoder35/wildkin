import { RefreshCw, X } from 'lucide-react';

export interface UpdateToastProps {
  onUpdate: () => void;
  onDismiss: () => void;
}

/** Bottom toast shown when a newer service worker has taken control of an open page. */
export function UpdateToast({ onUpdate, onDismiss }: UpdateToastProps) {
  return (
    <div className="update-toast-layer">
      <section className="update-toast" aria-label="New version available">
        <span className="update-toast__icon" aria-hidden="true">
          <RefreshCw size={19} strokeWidth={2.5} />
        </span>
        <div className="update-toast__copy" role="status" aria-live="polite" aria-atomic="true">
          <strong>New version available</strong>
          <span>Reload to update. Your climbs are saved.</span>
        </div>
        <button type="button" className="btn btn-gold btn-sm update-toast__action" onClick={onUpdate}>
          <RefreshCw size={14} strokeWidth={2.6} aria-hidden="true" />
          Update now
        </button>
        <button
          type="button"
          className="icon-btn icon-btn--sm update-toast__close"
          onClick={onDismiss}
          aria-label="Dismiss update notice"
          title="Not now"
        >
          <X size={17} aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}

export default UpdateToast;
