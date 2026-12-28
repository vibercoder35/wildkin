/// <reference types="vite/client" />

/**
 * Registers the offline-first service worker in production builds.
 * The worker is generated at build time as `/sw.js` with a full precache list.
 *
 * When a newer worker takes control of an already-open page, the page keeps
 * running the old bundle until it reloads. This module records that state so
 * the app can show an "Update now" toast instead of silently staying stale.
 */

export const UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000;

type UpdateListener = () => void;

const updateListeners = new Set<UpdateListener>();
let updateReady = false;

function markUpdateReady(): void {
  if (updateReady) return;
  updateReady = true;
  for (const listener of updateListeners) listener();
}

export function subscribeToUpdate(listener: UpdateListener): () => void {
  updateListeners.add(listener);
  return () => {
    updateListeners.delete(listener);
  };
}

export function isUpdateReady(): boolean {
  return updateReady;
}

/** Reload the page so the new service worker's cached build loads. */
export function reloadForUpdate(): void {
  if (typeof window !== 'undefined') window.location.reload();
}

export function registerServiceWorker(): () => void {
  if (!import.meta.env.PROD) return () => {};
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return () => {};

  const sw = navigator.serviceWorker;
  let controlled = Boolean(sw.controller);
  let registration: ServiceWorkerRegistration | null = null;
  let disposed = false;

  /* A controller change on an already-controlled page means a newer worker took over. */
  const onControllerChange = () => {
    if (controlled) {
      markUpdateReady();
    } else {
      /* First install: the worker claimed this page for offline play, not as an update. */
      controlled = true;
    }
  };
  sw.addEventListener('controllerchange', onControllerChange);

  const checkForUpdate = () => {
    if (disposed || !registration) return;
    if (!navigator.onLine) return;
    registration.update().catch(() => {
      /* Offline or update check blocked — the cached worker keeps serving. */
    });
  };

  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') checkForUpdate();
  };

  window.addEventListener('focus', checkForUpdate);
  window.addEventListener('online', checkForUpdate);
  document.addEventListener('visibilitychange', onVisibilityChange);
  const interval = window.setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL_MS);

  let cancelled = false;
  sw.register('/sw.js', { scope: '/', updateViaCache: 'none' })
    .then((reg) => {
      if (cancelled || disposed) return;
      registration = reg;

      const trackWorker = (worker: ServiceWorker | null) => {
        if (!worker) return;
        const onChange = () => {
          if (disposed) return;
          /* A worker waiting behind an active controller is a ready update. */
          if (worker.state === 'installed' && reg.waiting === worker && sw.controller) {
            markUpdateReady();
          }
        };
        worker.addEventListener('statechange', onChange);
        onChange();
      };

      reg.addEventListener('updatefound', () => trackWorker(reg.installing));
      trackWorker(reg.installing);
      if (reg.waiting && sw.controller) markUpdateReady();
    })
    .catch((error: unknown) => {
      console.warn('[wildkin] Service worker registration failed:', error);
    });

  return () => {
    cancelled = true;
    disposed = true;
    window.removeEventListener('focus', checkForUpdate);
    window.removeEventListener('online', checkForUpdate);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.clearInterval(interval);
    sw.removeEventListener('controllerchange', onControllerChange);
  };
}

/** True when the app is running as an installed PWA window. */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const media = typeof window.matchMedia === 'function' ? window.matchMedia('(display-mode: standalone)').matches : false;
  return media || nav.standalone === true;
}

/* ------------------------------ Install ---------------------------- */

type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform?: string }>;
}

const installListeners = new Set<() => void>();
let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
let installListenersAttached = false;

function notifyInstallListeners(): void {
  for (const listener of installListeners) listener();
}

/** Attach the browser install-prompt listeners once. Safe to call many times. */
export function initInstallPrompt(): void {
  if (installListenersAttached || typeof window === 'undefined') return;
  installListenersAttached = true;
  window.addEventListener('beforeinstallprompt', (event) => {
    // Keep the event so our own Install button can open the browser prompt later.
    event.preventDefault();
    deferredInstallPrompt = event as BeforeInstallPromptEvent;
    notifyInstallListeners();
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    notifyInstallListeners();
  });
}

export function subscribeToInstall(listener: () => void): () => void {
  initInstallPrompt();
  installListeners.add(listener);
  return () => {
    installListeners.delete(listener);
  };
}

export function canPromptInstall(): boolean {
  return deferredInstallPrompt !== null;
}

export interface InstallState {
  canPrompt: boolean;
  standalone: boolean;
  ios: boolean;
}

export function getInstallState(): InstallState {
  return { canPrompt: canPromptInstall(), standalone: isStandalone(), ios: isIos() };
}

/** Show the browser's native install prompt when it is available. */
export async function promptInstall(): Promise<InstallOutcome> {
  const promptEvent = deferredInstallPrompt;
  if (!promptEvent) return 'unavailable';
  deferredInstallPrompt = null;
  try {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    notifyInstallListeners();
    return choice.outcome === 'accepted' ? 'accepted' : 'dismissed';
  } catch {
    notifyInstallListeners();
    return 'unavailable';
  }
}

/** True on iPhone / iPad Safari, where the install action lives in the Share sheet. */
export function isIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const touchMac = navigator.platform === 'MacIntel' && (navigator.maxTouchPoints ?? 0) > 1;
  return /iPad|iPhone|iPod/.test(ua) || touchMac;
}

/* -------------------------- Persistent storage --------------------- */

type StorageManagerLike = {
  persist?: () => Promise<boolean>;
  persisted?: () => Promise<boolean>;
};

export function storageAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const key = 'wildkin.storage-test';
    window.localStorage.setItem(key, '1');
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

/** Ask the browser to keep Wildkin's saves instead of clearing them under storage pressure. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === 'undefined') return false;
  const storage = (navigator as Navigator & { storage?: StorageManagerLike }).storage;
  if (!storage || typeof storage.persist !== 'function') return false;
  try {
    if (typeof storage.persisted === 'function' && (await storage.persisted())) return true;
    return await storage.persist();
  } catch {
    return false;
  }
}

export async function isStoragePersisted(): Promise<boolean> {
  if (typeof navigator === 'undefined') return false;
  const storage = (navigator as Navigator & { storage?: StorageManagerLike }).storage;
  if (!storage || typeof storage.persisted !== 'function') return false;
  try {
    return await storage.persisted();
  } catch {
    return false;
  }
}

/* ---------------------------- Tab conflict ------------------------- */

type TabConflictListener = (conflict: boolean) => void;

const tabConflictListeners = new Set<TabConflictListener>();
let tabConflict = false;
const TAB_CHANNEL_NAME = 'wildkin-tabs';
const TAB_HEARTBEAT_MS = 2000;
const TAB_TIMEOUT_MS = 6500;
const TAB_STORAGE_PREFIX = 'wildkin.tab.';

function setTabConflict(next: boolean): void {
  if (tabConflict === next) return;
  tabConflict = next;
  for (const listener of tabConflictListeners) listener(tabConflict);
}

function randomTabId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Subscribe to the two-tab warning. Returns true while another Wildkin tab is open. */
export function subscribeToTabConflict(listener: TabConflictListener): () => void {
  initTabConflictWatcher();
  tabConflictListeners.add(listener);
  listener(tabConflict);
  return () => {
    tabConflictListeners.delete(listener);
  };
}

export function hasTabConflict(): boolean {
  return tabConflict;
}

let tabWatcherStarted = false;

function initTabConflictWatcher(): void {
  if (tabWatcherStarted || typeof window === 'undefined') return;
  tabWatcherStarted = true;
  const tabId = randomTabId();

  const setupBroadcast = (): (() => void) | null => {
    if (typeof BroadcastChannel === 'undefined') return null;
    let channel: BroadcastChannel;
    try {
      channel = new BroadcastChannel(TAB_CHANNEL_NAME);
    } catch {
      return null;
    }
    const peers = new Map<string, number>();
    const send = (type: 'hello' | 'ping' | 'pong' | 'bye', id: string) => {
      try {
        channel.postMessage({ type, id });
      } catch {
        /* channel closed */
      }
    };
    const refresh = () => {
      const now = Date.now();
      for (const [id, seen] of peers) {
        if (now - seen > TAB_TIMEOUT_MS) peers.delete(id);
      }
      setTabConflict(peers.size > 0);
    };
    channel.onmessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; id?: string } | null;
      if (!data || typeof data.type !== 'string' || typeof data.id !== 'string' || data.id === tabId) return;
      if (data.type === 'bye') {
        peers.delete(data.id);
        refresh();
        return;
      }
      peers.set(data.id, Date.now());
      if (data.type === 'hello' || data.type === 'ping') send('pong', tabId);
      refresh();
    };
    const beat = window.setInterval(() => {
      send('ping', tabId);
      refresh();
    }, TAB_HEARTBEAT_MS);
    const onUnload = () => send('bye', tabId);
    window.addEventListener('pagehide', onUnload);
    window.addEventListener('beforeunload', onUnload);
    send('hello', tabId);
    return () => {
      window.clearInterval(beat);
      window.removeEventListener('pagehide', onUnload);
      window.removeEventListener('beforeunload', onUnload);
      send('bye', tabId);
      try {
        channel.close();
      } catch {
        /* ignore */
      }
    };
  };

  const setupStorage = (): (() => void) | null => {
    if (!storageAvailable()) return null;
    const myKey = TAB_STORAGE_PREFIX + tabId;
    const write = (stamp: number) => {
      try {
        window.localStorage.setItem(myKey, String(stamp));
      } catch {
        /* ignore */
      }
    };
    const scan = () => {
      const now = Date.now();
      let found = false;
      try {
        for (let i = 0; i < window.localStorage.length; i += 1) {
          const key = window.localStorage.key(i);
          if (!key || !key.startsWith(TAB_STORAGE_PREFIX) || key === myKey) continue;
          const stamp = Number(window.localStorage.getItem(key));
          if (Number.isFinite(stamp) && now - stamp <= TAB_TIMEOUT_MS) found = true;
        }
      } catch {
        /* ignore */
      }
      setTabConflict(found);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key && event.key.startsWith(TAB_STORAGE_PREFIX) && event.key !== myKey) scan();
    };
    write(Date.now());
    scan();
    const beat = window.setInterval(() => {
      write(Date.now());
      scan();
    }, TAB_HEARTBEAT_MS);
    const onUnload = () => {
      try {
        window.localStorage.removeItem(myKey);
      } catch {
        /* ignore */
      }
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('pagehide', onUnload);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      window.clearInterval(beat);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pagehide', onUnload);
      window.removeEventListener('beforeunload', onUnload);
      onUnload();
    };
  };

  setupBroadcast() ?? setupStorage();
}

if (typeof window !== 'undefined') initInstallPrompt();
