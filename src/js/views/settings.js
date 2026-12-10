import { h, set, clear } from '../dom.js';
import { pageHeader, section, badge } from '../ui/components.js';
import { BUILD_INFO } from '../build-info.js';
import { storageAvailable } from '../storage.js';
import { prefs } from '../prefs.js';
import { confirmDialog } from '../ui/dialog.js';
import { toast } from '../ui/toast.js';
import { progressKeys } from '../catalog/types.js';
import { renderBackup } from './backup.js';

const ENV_LABEL = { production: 'Production', staging: 'Staging', dev: 'Development' };

function whatsNew() {
  const box = h('div', { class: 'card whats-new', 'aria-live': 'polite' }, h('p', { class: 'muted', text: 'Loading What\'s new…' }));
  fetch('changelog.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .then((notes) => {
      clear(box);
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
    .catch(() => set(box, h('p', { class: 'muted', text: 'What\'s new is not available in this build.' })));
  return box;
}

function switchRow({ id, title, desc, checked, onChange }) {
  return h('div', { class: 'setting' },
    h('label', { class: 'setting-text', for: id }, h('p', { class: 'setting-title', text: title }), desc && h('p', { class: 'setting-desc', text: desc })),
    h('span', { class: 'switch' }, h('input', { type: 'checkbox', role: 'switch', id, checked, onchange: (e) => onChange(e.target.checked) }), h('span', { class: 'switch-track', 'aria-hidden': 'true' })));
}

function progressSection({ catalog, progress }) {
  const box = h('div', { class: 'card' });
  const render = () => set(box, ...catalog.collections.map((c) => {
    const ids = progressKeys(c);
    const done = progress.count(c.items);
    return h('div', { class: 'setting' },
      h('div', { class: 'setting-text' }, h('p', { class: 'setting-title', text: c.title }), h('p', { class: 'setting-desc', text: `${done} of ${c.items.length} ${c.completion.label.toLowerCase()}` })),
      h('button', {
        type: 'button', class: 'btn btn-ghost', disabled: !done, dataset: { reset: c.id },
        onclick: async () => {
          const ok = await confirmDialog({ title: `Reset ${c.shortTitle}?`, body: `This clears ${done} ${c.completion.label.toLowerCase()} mark${done === 1 ? '' : 's'} on this device. You can undo straight afterwards.`, confirmLabel: 'Reset', danger: true });
          if (!ok) return;
          const snap = progress.snapshot(ids);
          progress.reset(ids);
          toast(`${c.shortTitle} progress reset`, { actionLabel: 'Undo', onAction: () => progress.restore(snap), timeout: 10000 });
        },
      }, 'Reset'));
  }));
  render();
  progress.subscribe(render);
  return box;
}

function credits(catalog) {
  return h('div', { class: 'card prose' },
    h('p', { text: 'Locations are summarised in our own words from the guides below. Each spot in the app lists the guides that report it. Spots marked "1 guide" have no second source yet, and nothing is marked as checked in-game until someone has checked it.' }),
    ...catalog.collections.map((c) => h('div', {},
      h('p', { class: 'setting-title', text: c.title }),
      h('ul', { class: 'sources' }, c.sources.map((s) => h('li', {},
        h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, `${s.publisher}: ${s.title}`),
        s.license ? ` (${s.license})` : '',
        s.note ? h('span', { class: 'muted', text: ` ${s.note}` }) : null))))),
    h('p', {}, 'Map data: ', h('a', { href: 'https://map.gtadb.org', target: '_blank', rel: 'noopener noreferrer' }, 'GTADB'), ' landmark positions, ',
      h('a', { href: 'https://creativecommons.org/licenses/by/4.0/', target: '_blank', rel: 'noopener noreferrer' }, 'CC BY 4.0'), '.'));
}

export function renderSettings({ catalog, progress } = {}) {
  return h('div', { class: 'view' },
    pageHeader({ title: 'Settings', kicker: 'App' }),
    section('Preferences', h('div', { class: 'card' },
      catalog?.collections.some((c) => c.availability?.editions?.length) && switchRow({ id: 'hide-editions', title: 'Hide edition-exclusive collections', desc: 'For players without the edition they need. Progress is kept.', checked: prefs.get().hideEditionExclusive, onChange: (v) => prefs.update({ hideEditionExclusive: v }) }),
      switchRow({ id: 'show-spoilers', title: 'Show spoilers', desc: 'Reveal late-game entries everywhere. Off by default.', checked: prefs.get().showSpoilers, onChange: (v) => prefs.update({ showSpoilers: v, revealed: v ? prefs.get().revealed : [] }) }))),
    catalog && section('Progress', progressSection({ catalog, progress })),
    catalog && (() => { const b = renderBackup({ catalog, progress }); return b && section('Backup and restore', b); })(),
    catalog && section('Sources and credits', credits(catalog)),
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
