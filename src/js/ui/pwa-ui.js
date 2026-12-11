// Offline badge, "Update ready" banner and the Settings "Install and offline"
// card (#9). State comes from ../pwa.js.
import { h, set } from '../dom.js';
import { icon } from './icons.js';
import { confirmDialog } from './dialog.js';
import { toast } from './toast.js';
import { pwaState, onPwaChange, applyUpdate, promptInstall, isIos, workerInfo, clearSavedMapAreas } from '../pwa.js';

// Small pill in the app bar while the device is offline.
export function offlineBadge() {
  const el = h('span', { class: 'net-badge', role: 'status', dataset: { testid: 'offline-badge' } }, icon('offline', { size: 16 }), h('span', { text: 'Offline' }));
  const render = (s) => { el.hidden = s.online; };
  render(pwaState());
  onPwaChange(render);
  return el;
}

// Shown above the tab bar when a new version has downloaded. The user decides
// when to reload; "Later" hides it until the next new version.
export function updateBanner() {
  let dismissed = false;
  const el = h('div', { class: 'update-banner', role: 'region', 'aria-label': 'App update', dataset: { testid: 'update-banner' } },
    h('span', { class: 'update-icon', 'aria-hidden': 'true' }, icon('refresh', { size: 20 })),
    h('p', { class: 'update-text' }, h('strong', { text: 'Update ready. ' }), 'Reload to get the new version. Your progress is kept.'),
    h('div', { class: 'update-actions' },
      h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => { dismissed = true; el.hidden = true; } }, 'Later'),
      h('button', { type: 'button', class: 'btn btn-primary', dataset: { testid: 'update-reload' }, onclick: (e) => { e.currentTarget.disabled = true; applyUpdate(); } }, 'Reload')));
  let was = false;
  const render = (s) => {
    if (s.updateReady && !was) dismissed = false;
    was = s.updateReady;
    el.hidden = !s.updateReady || dismissed;
  };
  render(pwaState());
  onPwaChange(render);
  return el;
}

const fmtMB = (bytes) => `${(bytes / 1024 / 1024).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;

// Settings: install guidance plus what works offline on this device.
export function installSection() {
  const install = h('div', { class: 'setting', dataset: { testid: 'install-row' } });
  const offline = h('div', { class: 'setting', dataset: { testid: 'offline-row' } });
  const maps = h('div', { class: 'setting', dataset: { testid: 'map-cache-row' } });

  const renderInstall = (s) => {
    let desc;
    let action = null;
    if (s.installed) desc = 'You are using the installed app.';
    else if (s.canInstall) {
      desc = 'Add atlasVI to your home screen or desktop. It opens full screen and works offline.';
      action = h('button', { type: 'button', class: 'btn btn-primary', dataset: { testid: 'install-button' }, onclick: async () => {
        const outcome = await promptInstall();
        if (outcome === 'accepted') toast('atlasVI is being installed.');
      } }, icon('download', { size: 18 }), ' Install');
    } else if (isIos()) desc = 'In Safari, tap the Share button, then Add to Home Screen. atlasVI then opens full screen and works offline.';
    else desc = 'If your browser supports it, choose Install or Add to Home Screen from its menu. Otherwise keep using atlasVI in the browser.';
    set(install, h('div', { class: 'setting-text' }, h('p', { class: 'setting-title', text: s.installed ? 'Installed' : 'Install atlasVI' }), h('p', { class: 'setting-desc', text: desc })), action);
  };

  const renderOffline = (s) => {
    let title;
    let desc;
    if (!s.supported) { title = 'Offline use not available'; desc = 'This browser can\'t keep a copy of the app. Everything still works while you are online, and progress is saved on this device.'; }
    else if (s.error) { title = 'Offline use not available'; desc = 'The offline copy could not be set up. Everything still works while you are online.'; }
    else if (s.offlineReady) { title = 'Ready for offline use'; desc = 'Checklists, search, location guides and progress work without a connection. Changes are saved on this device straight away.'; }
    else { title = 'Setting up offline use…'; desc = 'Downloading the app (about 2 MB) for offline use. The full map is not downloaded.'; }
    set(offline, h('div', { class: 'setting-text' }, h('p', { class: 'setting-title', dataset: { testid: 'offline-status' }, text: title }), h('p', { class: 'setting-desc', text: desc })));
  };

  const renderMaps = async () => {
    const info = pwaState().offlineReady ? await workerInfo() : null;
    if (!info) { maps.hidden = true; return; }
    maps.hidden = false;
    const est = await navigator.storage?.estimate?.().catch(() => null);
    const desc = `${info.tiles} map ${info.tiles === 1 ? 'piece' : 'pieces'} saved from areas you viewed (up to ${info.maxTiles}). Other areas show blank while offline.${est?.usage ? ` atlasVI uses about ${fmtMB(est.usage)} on this device.` : ''}`;
    set(maps,
      h('div', { class: 'setting-text' }, h('p', { class: 'setting-title', text: 'Saved map areas' }), h('p', { class: 'setting-desc', dataset: { testid: 'map-cache-desc' }, text: desc })),
      h('button', { type: 'button', class: 'btn btn-ghost', disabled: !info.tiles, onclick: async () => {
        const ok = await confirmDialog({ title: 'Clear saved map areas?', body: 'Map pieces download again when you view them online. Your progress is not affected.', confirmLabel: 'Clear' });
        if (!ok) return;
        await clearSavedMapAreas();
        toast('Saved map areas cleared.');
        renderMaps();
      } }, 'Clear'));
  };

  const box = h('div', { class: 'card pwa-card' }, install, offline, maps);
  maps.hidden = true;
  const render = (s) => { renderInstall(s); renderOffline(s); };
  render(pwaState());
  renderMaps();
  let ready = pwaState().offlineReady;
  box.destroy = onPwaChange((s) => { render(s); if (s.offlineReady && !ready) { ready = true; renderMaps(); } });
  return box;
}
