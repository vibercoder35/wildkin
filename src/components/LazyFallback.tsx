/** Lightweight fallbacks shown while a lazy-loaded screen or modal chunk loads. */
import type { CSSProperties } from 'react';

const FILL_STYLE: CSSProperties = {
  minHeight: '100vh',
  display: 'grid',
  placeItems: 'center',
  padding: '2rem',
  background: '#10261f',
  color: '#f5ead0',
  textAlign: 'center',
  fontFamily: 'inherit',
  fontSize: '0.95rem',
  fontWeight: 700,
  letterSpacing: '0.01em',
};

const OVERLAY_STYLE: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 70,
  display: 'grid',
  placeItems: 'center',
  padding: '1.5rem',
  background: 'rgba(6, 16, 13, 0.62)',
  color: '#f5ead0',
  textAlign: 'center',
  fontSize: '0.9rem',
  fontWeight: 700,
};

const INLINE_STYLE: CSSProperties = {
  padding: '1rem 0.25rem',
  color: 'inherit',
  fontSize: '0.88rem',
  fontWeight: 600,
  textAlign: 'center',
};

/** Full-screen loading state for a lazy route/screen. */
export function ScreenLoading({ label = 'Loading Wildkin…' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" style={FILL_STYLE}>
      <span>{label}</span>
    </div>
  );
}

/** Dim overlay used while a lazy dialog component loads. */
export function OverlayLoading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" style={OVERLAY_STYLE}>
      <span>{label}</span>
    </div>
  );
}

/** Inline loading text for content inside an already-open modal. */
export function InlineLoading({ label = 'Loading…' }: { label?: string }) {
  return (
    <p role="status" aria-live="polite" style={INLINE_STYLE}>
      {label}
    </p>
  );
}
