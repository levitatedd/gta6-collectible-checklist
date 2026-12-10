import { h } from '../dom.js';
import { pageHeader, section, badge } from '../ui/components.js';
import { BUILD_INFO } from '../build-info.js';
import { storageAvailable } from '../storage.js';

const ENV_LABEL = { production: 'Production', staging: 'Staging', dev: 'Development' };

function whatsNew() {
  const box = h('div', { class: 'card whats-new', 'aria-live': 'polite' }, h('p', { class: 'muted', text: 'Loading What\'s new…' }));
  fetch('changelog.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .then((notes) => {
      box.replaceChildren();
      const releases = [notes.upcoming, ...(notes.releases || [])].filter(Boolean);
      if (!releases.length) { box.append(h('p', { class: 'muted', text: 'No release notes yet.' })); return; }
      for (const r of releases.slice(0, 6)) {
        box.append(h('div', { class: 'release' },
          h('h3', { class: 'release-title' }, r === notes.upcoming ? `Coming next · ${r.version}` : `Version ${r.version}`, r.date && h('span', { class: 'muted', text: ` · ${r.date}` })),
          ...[['new', 'New'], ['improved', 'Improved'], ['fixed', 'Fixed']].filter(([k]) => r[k]?.length).map(([k, label]) =>
            h('div', { class: 'release-group' }, h('p', { class: 'release-label', text: label }),
              h('ul', {}, r[k].map((c) => h('li', { text: c.title }))))),
        ));
      }
    })
    .catch(() => box.replaceChildren(h('p', { class: 'muted', text: 'What\'s new is not available in this build.' })));
  return box;
}

export function renderSettings({ extraSections = [] } = {}) {
  return h('div', { class: 'view' },
    pageHeader({ title: 'Settings', kicker: 'App' }),
    ...extraSections,
    section('About',
      h('div', { class: 'card prose' },
        h('p', { text: 'An unofficial fan-made companion for tracking GTA VI collectibles. Not affiliated with or endorsed by Rockstar Games or Take-Two Interactive.' }),
        h('p', { text: 'Your progress is stored only in this browser. There are no accounts, no tracking and no ads.' }),
        !storageAvailable() && h('p', { class: 'warn', text: 'This browser is blocking storage, so progress will be lost when you close the page.' }))),
    section('What\'s new', whatsNew()),
    section('Version',
      h('dl', { class: 'card kv' },
        h('dt', { text: 'Version' }), h('dd', { 'data-testid': 'app-version', text: BUILD_INFO.version }),
        h('dt', { text: 'Build' }), h('dd', { text: BUILD_INFO.build }),
        h('dt', { text: 'Environment' }), h('dd', {}, badge(ENV_LABEL[BUILD_INFO.env] || BUILD_INFO.env, BUILD_INFO.env === 'production' ? 'neutral' : 'warn')))));
}
