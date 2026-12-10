import { h, clear } from './dom.js';
import { icon, brandMark } from './ui/icons.js';
import { mountToasts } from './ui/toast.js';
import { onRoute, href } from './router.js';
import { BUILD_INFO } from './build-info.js';
import { renderHome } from './views/home.js';
import { renderChecklist } from './views/checklist.js';
import { renderSettings } from './views/settings.js';

const TABS = [
  { name: 'home', label: 'Home', icon: 'home', render: renderHome },
  { name: 'checklist', label: 'Checklist', icon: 'list', render: renderChecklist },
  { name: 'settings', label: 'Settings', icon: 'settings', render: renderSettings },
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
      h('a', { class: 'brand', href: href('home'), 'aria-label': 'GTA VI Collectibles home' }, brandMark(30),
        h('span', { class: 'brand-text' }, h('span', { class: 'brand-name', text: 'Collectibles' }), h('span', { class: 'brand-sub', text: 'for GTA VI · unofficial' }))),
      BUILD_INFO.env !== 'production' && h('span', { class: 'env-badge', text: BUILD_INFO.env })),
    view,
    h('nav', { class: 'tabbar', 'aria-label': 'Main' }, tabs),
    h('div', { class: 'toasts', 'aria-live': 'polite' }));
  mountToasts(root.querySelector('.toasts'));
  return { view, tabs };
}

function start() {
  const { view, tabs } = shell();
  let current = null;
  onRoute((route) => {
    const tab = TABS.find((t) => t.name === route.name) || TABS[0];
    for (const a of tabs) {
      if (a.dataset.tab === tab.name) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    const changedTab = current !== tab.name;
    current = tab.name;
    view.replaceChildren(tab.render({ route }));
    document.title = `${tab.label} · GTA VI Collectibles (unofficial)`;
    if (changedTab) window.scrollTo(0, 0);
  });
}

start();
