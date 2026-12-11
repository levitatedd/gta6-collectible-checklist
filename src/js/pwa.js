// Installable app and offline support (#9): registers this environment's
// service worker (sw.js, built by scripts/build.mjs), tracks online/offline,
// offers an update when a new version has downloaded, and keeps the browser's
// own install prompt for the Settings "Install app" button.
//
// The app works the same without a service worker (unsupported browsers,
// blocked storage, http://). Progress is in localStorage and never touched here.

const listeners = new Set();
const state = {
  supported: typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof window !== 'undefined' && window.isSecureContext,
  offlineReady: false, // this environment's worker is active
  controlled: false, // this page was loaded through it
  updateReady: false,
  online: typeof navigator === 'undefined' ? true : navigator.onLine !== false,
  canInstall: false, // the browser offered its install prompt
  installed: false,
  error: null,
};
let registration = null;
let installEvent = null;
let reloading = false;

export const pwaState = () => ({ ...state });
export function onPwaChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function update(patch) {
  Object.assign(state, patch);
  for (const fn of listeners) fn(pwaState());
}

export const swUrl = () => new URL('sw.js', location.href).href;

export function isStandalone() {
  return Boolean(window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true);
}

// iPhone/iPad Safari has no install prompt; installing is Share > Add to Home Screen.
export function isIos(ua = navigator.userAgent, touchPoints = navigator.maxTouchPoints || 0) {
  return /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && touchPoints > 1);
}

export function initPwa() {
  if (typeof window === 'undefined') return;
  update({ installed: isStandalone() });
  window.addEventListener('online', () => update({ online: true }));
  window.addEventListener('offline', () => update({ online: false }));
  window.addEventListener('beforeinstallprompt', (e) => {
    // Keep the browser's own prompt for the Install button instead of showing it at once.
    e.preventDefault();
    installEvent = e;
    update({ canInstall: true });
  });
  window.addEventListener('appinstalled', () => { installEvent = null; update({ canInstall: false, installed: true }); });
  // Installed apps ask the browser to keep their storage (progress included).
  if (state.installed) navigator.storage?.persist?.().catch(() => {});
  if (state.supported) register();
}

async function register() {
  const sw = navigator.serviceWorker;
  update({ controlled: sw.controller?.scriptURL === swUrl() });
  try {
    // Scope './' is this environment's folder: / for production, /staging/ for staging.
    registration = await sw.register('sw.js', { scope: './', updateViaCache: 'none' });
  } catch (e) {
    update({ error: String(e?.message || e) });
    console.warn('Offline support is unavailable:', e);
    return;
  }
  const reg = registration;
  const watch = (worker) => {
    if (!worker) return;
    const check = () => {
      if (worker.state === 'activated' && reg.active === worker) update({ offlineReady: true });
      // A new version finished downloading while an older one is running.
      if (worker.state === 'installed' && reg.active) update({ updateReady: true });
      if (worker.state === 'redundant' && !reg.waiting) update({ updateReady: false });
    };
    worker.addEventListener('statechange', check);
    check();
  };
  // Production's worker (scope /) also covers /staging/ until staging's own
  // worker exists. It passes every staging request to the network, but this
  // page should not stay under it: reload once onto our own worker.
  const foreign = sw.controller && sw.controller.scriptURL !== swUrl();
  if (foreign) {
    const flag = `atlasvi-sw-swap:${reg.scope}`;
    const swap = () => {
      try { if (sessionStorage.getItem(flag)) return; sessionStorage.setItem(flag, '1'); } catch { return; }
      reloading = true;
      location.reload();
    };
    if (reg.active?.state === 'activated') swap();
    else {
      const w = reg.installing || reg.waiting || reg.active;
      w?.addEventListener('statechange', () => { if (w.state === 'activated') swap(); });
    }
  }
  if (reg.active) update({ offlineReady: true });
  if (reg.waiting && reg.active) update({ updateReady: true });
  watch(reg.installing);
  reg.addEventListener('updatefound', () => watch(reg.installing));
  // Reload once when a new version takes over (after the user chose to update,
  // possibly in another tab). Only for this environment's own worker.
  sw.addEventListener('controllerchange', () => {
    const mine = sw.controller?.scriptURL === swUrl();
    if (!mine || reloading) return;
    if (state.controlled) { reloading = true; location.reload(); } else update({ controlled: true });
  });
  // Look for a new version when the app comes back to the foreground or online.
  let last = Date.now();
  const maybeCheck = () => {
    if (document.visibilityState !== 'visible' || !navigator.onLine || Date.now() - last < 30 * 60 * 1000) return;
    last = Date.now();
    checkForUpdate();
  };
  document.addEventListener('visibilitychange', maybeCheck);
  window.addEventListener('online', () => { last = 0; maybeCheck(); });
}

export async function checkForUpdate() {
  try { await registration?.update(); } catch { /* offline or server error: keep the current version */ }
}

// User chose "Reload": let the waiting version take over; controllerchange reloads.
export function applyUpdate() {
  const waiting = registration?.waiting;
  if (!waiting) { location.reload(); return; }
  reloading = false;
  update({ controlled: true });
  waiting.postMessage({ type: 'SKIP_WAITING' });
  // Fallback if the browser never reports the change.
  setTimeout(() => { if (!reloading) { reloading = true; location.reload(); } }, 4000);
}

export async function promptInstall() {
  if (!installEvent) return null;
  const e = installEvent;
  installEvent = null;
  update({ canInstall: false });
  await e.prompt();
  const choice = await e.userChoice.catch(() => null);
  return choice?.outcome || null;
}

// Ask this environment's worker for cache details (Settings > Offline).
export function workerInfo(type = 'GET_INFO', reply = 'INFO') {
  const worker = registration?.active;
  if (!worker) return Promise.resolve(null);
  return new Promise((resolve) => {
    const timer = setTimeout(() => { navigator.serviceWorker.removeEventListener('message', onMsg); resolve(null); }, 3000);
    function onMsg(e) {
      if (e.source?.scriptURL !== worker.scriptURL || e.data?.type !== reply) return;
      clearTimeout(timer);
      navigator.serviceWorker.removeEventListener('message', onMsg);
      resolve(e.data);
    }
    navigator.serviceWorker.addEventListener('message', onMsg);
    worker.postMessage({ type });
  });
}

export const clearSavedMapAreas = () => workerInfo('CLEAR_TILES', 'TILES_CLEARED');
