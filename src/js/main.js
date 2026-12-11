import { h, clear, set } from './dom.js';
import { icon } from './ui/icons.js';
import { mountToasts, toast } from './ui/toast.js';
import { onRoute, href } from './router.js';
import { BUILD_INFO } from './build-info.js';
import { key } from './storage.js';
import { loadCatalog } from './catalog/load.js';
import { createProgress } from './progress.js';
import { createHomeView } from './views/home.js';
import { createChecklistIndex } from './views/checklist.js';
import { createCollectionView } from './views/collection.js';
import { createSettingsView } from './views/settings.js';
import { createMissablesView } from './views/missables.js';
import { createMapView, mapHref } from './views/map.js';
import { initPwa } from './pwa.js';
import { offlineBadge, updateBanner } from './ui/pwa-ui.js';

const TABS = [
  { name: 'home', label: 'Home', icon: 'home' },
  { name: 'checklist', label: 'Checklist', icon: 'list' },
  { name: 'map', label: 'Map', icon: 'map' },
  { name: 'settings', label: 'Settings', icon: 'settings' },
];

function shell() {
  const root = document.getElementById('app');
  clear(root);
  const view = h('main', { id: 'view', class: 'main', tabindex: '-1' });
  const tabs = TABS.map((t) => h('a', { class: 'tab', href: href(t.name), dataset: { tab: t.name } },
    h('span', { class: 'tab-icon' }, icon(t.icon)), h('span', { class: 'tab-label', text: t.label })));
  root.append(
    h('a', { class: 'skip-link', href: '#view', onclick: (e) => { e.preventDefault(); view.focus(); } }, 'Skip to content'),
    h('header', { class: 'app-bar' },
      h('a', { class: 'brand', href: href('home'), 'aria-label': 'atlasVI home' },
        h('span', { class: 'brand-text' },
          h('img', { class: 'brand-wordmark', src: 'img/brand/logo-wordmark.svg', alt: 'atlasVI', width: '357', height: '90' }),
          h('span', { class: 'brand-sub', text: 'GTA VI companion · unofficial' }))),
      h('span', { class: 'app-bar-status' },
        offlineBadge(),
        BUILD_INFO.env !== 'production' && h('span', { class: 'env-badge', text: BUILD_INFO.env }))),
    view,
    updateBanner(),
    h('nav', { class: 'tabbar', 'aria-label': 'Main' }, tabs),
    h('div', { class: 'toasts', 'aria-live': 'polite' }));
  mountToasts(root.querySelector('.toasts'));
  return { view, tabs };
}

function viewFor(route, ctx) {
  switch (route.name) {
    case 'checklist':
      if (route.params[0]) return createCollectionView({ ...ctx, collectionId: route.params[0] });
      return createChecklistIndex(ctx);
    case 'missables':
      return createMissablesView(ctx);
    case 'map':
      return createMapView(ctx);
    case 'settings':
      return createSettingsView(ctx);
    default:
      return createHomeView(ctx);
  }
}

const viewKey = (route) => (route.name === 'checklist' && route.params[0] ? `collection:${route.params[0]}` : route.name === 'missables' || TABS.some((t) => t.name === route.name) ? route.name : 'home');

async function start() {
  initPwa();
  const { view, tabs } = shell();
  set(view, h('p', { class: 'loading muted', text: 'Loading collections…' }));
  let catalog;
  try {
    catalog = await loadCatalog();
  } catch (e) {
    set(view, h('div', { class: 'view' }, h('div', { class: 'empty' },
      h('p', { class: 'empty-title', text: 'Could not load the collections' }),
      h('p', { class: 'empty-body', text: 'Check your connection and reload. Your saved progress is safe.' }),
      h('button', { type: 'button', class: 'btn btn-primary', onclick: () => location.reload() }, 'Reload'))));
    console.error(e);
    return;
  }
  const progress = createProgress({ replacements: catalog.replacements });
  if (progress.notes.includes('malformed')) toast('Saved progress could not be read, so this list starts empty. The unreadable copy was kept.');
  if (progress.readOnly) toast('Progress was saved by a newer version of the app. Reload to update before making changes.');
  // Another tab of the same environment changed progress.
  window.addEventListener('storage', (e) => { if (e.key === key('progress')) progress.reload(); });
  const ctx = { catalog, progress, mapHref };

  let current = null;
  onRoute((route) => {
    const k = viewKey(route);
    const tabName = k.startsWith('collection:') || k === 'missables' ? 'checklist' : k;
    for (const a of tabs) {
      if (a.dataset.tab === tabName) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    if (!current || current.key !== k) {
      current?.destroy?.();
      current = viewFor(route, ctx) || createChecklistIndex(ctx);
      set(view, current.el);
      document.body.classList.toggle('is-full-bleed', Boolean(current.fullBleed));
      window.scrollTo(0, 0);
    }
    current.update?.(route);
    document.title = `${current.title} · atlasVI`;
  });
}

start();
