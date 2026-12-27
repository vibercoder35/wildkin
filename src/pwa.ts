/// <reference types="vite/client" />

/**
 * Registers the offline-first service worker in production builds.
 * The worker is generated at build time as `/sw.js` with a full precache list.
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD) return;
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  const register = (): void => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        // Check for a fresh worker when the tab regains focus.
        window.addEventListener('focus', () => {
          registration.update().catch(() => {
            /* Offline or update check blocked — the cached worker keeps serving. */
          });
        });
      })
      .catch((error: unknown) => {
        console.warn('[wildkin] Service worker registration failed:', error);
      });
  };

  if (document.readyState === 'complete') {
    register();
  } else {
    window.addEventListener('load', register, { once: true });
  }
}

/** True when the app is running as an installed PWA window. */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const media = typeof window.matchMedia === 'function' ? window.matchMedia('(display-mode: standalone)').matches : false;
  return media || nav.standalone === true;
}
