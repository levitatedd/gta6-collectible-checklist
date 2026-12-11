import { h, set, clear } from '../dom.js';
import { pageHeader, section, badge } from '../ui/components.js';
import { BUILD_INFO } from '../build-info.js';
import { storageAvailable } from '../storage.js';
import { prefs } from '../prefs.js';
import { confirmDialog } from '../ui/dialog.js';
import { toast } from '../ui/toast.js';
import { progressKeys } from '../catalog/types.js';
import { renderBackup } from './backup.js';
import { chapterSelect } from '../ui/chapter.js';
import { coverage } from '../home-stats.js';
import { installSection } from '../ui/pwa-ui.js';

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

const ext = (url, text) => h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, text);

// Guide sources, deduplicated by URL and grouped by the first collection that
// cites them (#23). Detail sheets no longer repeat them.
export function sourceGroups(catalog) {
  const byUrl = new Map();
  const add = (s, group) => {
    const e = byUrl.get(s.url);
    if (e) { if (!e.groups.includes(group)) e.groups.push(group); } else byUrl.set(s.url, { source: s, groups: [group] });
  };
  for (const c of catalog.collections) for (const s of c.sources) add(s, c.title);
  for (const s of catalog.placeSources || []) add(s, 'Map services');
  const groups = new Map();
  for (const e of byUrl.values()) {
    const g = e.groups[0];
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(e);
  }
  return { count: byUrl.size, groups: [...groups.entries()].map(([title, entries]) => ({ title, entries })) };
}

// Credits that licences or source owners ask for stay visible, never collapsed.
function requiredCredits(catalog) {
  const seen = new Set();
  const asked = catalog.collections.flatMap((c) => c.sources).concat(catalog.placeSources || [])
    .filter((s) => (s.credit || s.license) && !seen.has(s.url) && seen.add(s.url));
  return h('div', { class: 'card prose credits-required', dataset: { testid: 'required-credits' } },
    h('p', {}, 'Base map: ', ext('https://map.gtadb.org', 'GTADB'), ' tiles and landmark positions, ', ext('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0'), '. Map art © Rockstar Games.'),
    asked.filter((s) => !s.url.startsWith('https://map.gtadb.org')).map((s) => h('p', {}, `${s.publisher}: `, ext(s.url, s.title), s.license ? ` (${s.license})` : '')));
}

function sourcesList(catalog) {
  const { count, groups } = sourceGroups(catalog);
  return h('details', { class: 'card sources-details', id: 'sources' },
    h('summary', {}, h('span', { class: 'summary-text' }, h('span', { class: 'summary-label', text: 'Guide sources' }), h('span', { class: 'summary-count', text: `${count} guides and data sets` }))),
    h('div', { class: 'prose' },
      h('p', { class: 'muted', text: 'Locations are summarised in our own words from these guides. In the app, each spot shows how many guides report it; "1 guide" means there is no second source yet, and nothing is marked as checked in-game until someone has checked it.' }),
      groups.map((g) => h('div', { class: 'source-group' },
        h('h3', { class: 'setting-title', text: g.title }),
        h('ul', { class: 'sources' }, g.entries.map(({ source: s, groups: also }) => h('li', {},
          ext(s.url, `${s.publisher}: ${s.title}`),
          s.license ? h('span', { class: 'muted', text: ` ${s.license}.` }) : null,
          s.retrieved || s.note ? null : h('span', { class: 'muted', text: ' Not compared yet.' }),
          s.note ? h('span', { class: 'muted', text: ` ${s.note}` }) : null,
          also.length > 1 ? h('span', { class: 'muted', text: ` Also used for ${also.slice(1).join(', ')}.` }) : null)))))));
}

// Data coverage (#58): how much of the catalog has reported spots and map
// positions. Moved here from Home; expanded analytics are #48.
function coverageSection(catalog) {
  const box = h('div', { class: 'card coverage', id: 'coverage' });
  const render = () => set(box, ...coverageBody(prefs.visibleCollections(catalog)));
  render();
  prefs.subscribe(render);
  return box;
}

function coverageBody(cols) {
  const cov = coverage(cols);
  const reported = cols.filter((c) => c.total.status !== 'confirmed');
  return [
    h('dl', { class: 'kv' },
      h('dt', { text: 'Reported spots' }), h('dd', { dataset: { testid: 'coverage-spots' }, text: String(cov.spots) }),
      h('dt', { text: 'Spots on the map' }), h('dd', { dataset: { testid: 'coverage-mapped' }, text: String(cov.mapped) })),
    h('ul', { class: 'coverage-list' }, cov.rows.map((r) => h('li', { dataset: { coverage: r.collection.id } },
      h('span', { class: 'setting-title', text: r.collection.shortTitle }),
      h('span', { class: 'muted', text: ` ${r.spots} ${r.spots === 1 ? 'spot' : 'spots'} · ${r.mapped} on the map` }),
      r.collection.total.status !== 'confirmed' ? h('span', {}, ' ', badge(r.collection.total.status === 'reported' ? 'Reported' : 'Unconfirmed', 'warn')) : null))),
    h('p', { class: 'setting-desc', text: `A spot is one reported place to find an item; some items have several. ${reported.length ? 'Totals marked Reported come from published guides and have not been confirmed in-game for this app, so completion here tracks this list, not official game completion. ' : ''}Spots without a map position are still listed in each collection.` }),
  ];
}

// Story progress (#6): the player's chapter hides items from later chapters.
function storySection(catalog) {
  const select = chapterSelect(catalog, { id: 'settings-chapter' });
  if (!select) return null;
  return section('Story progress', h('div', { class: 'card' },
    h('div', { class: 'setting' },
      h('label', { class: 'setting-text', for: 'settings-chapter' }, h('p', { class: 'setting-title', text: 'Your current chapter' }),
        h('p', { class: 'setting-desc', text: 'Used to hide things from later chapters and to show what you could miss. Leave it unset to hide nothing extra.' })),
      select),
    switchRow({ id: 'hide-later', title: 'Hide later chapters', desc: 'Names and details of items from chapters after yours stay hidden until you reveal them.', checked: prefs.get().hideLaterChapters, onChange: (v) => prefs.update({ hideLaterChapters: v }) })));
}

export function renderSettings({ catalog, progress } = {}) {
  const install = installSection();
  const el = h('div', { class: 'view' },
    pageHeader({ title: 'Settings', kicker: 'App' }),
    section('Install and offline', install),
    section('Preferences', h('div', { class: 'card' },
      catalog?.collections.some((c) => c.availability?.editions?.length) && switchRow({ id: 'hide-editions', title: 'Hide edition-exclusive collections', desc: 'For players without the edition they need. Progress is kept.', checked: prefs.get().hideEditionExclusive, onChange: (v) => prefs.update({ hideEditionExclusive: v }) }),
      switchRow({ id: 'show-spoilers', title: 'Show spoilers', desc: 'Reveal late-game entries everywhere. Off by default.', checked: prefs.get().showSpoilers, onChange: (v) => prefs.update({ showSpoilers: v, revealed: v ? prefs.get().revealed : [] }) }))),
    catalog && storySection(catalog),
    catalog && section('Progress', progressSection({ catalog, progress })),
    catalog && (() => { const b = renderBackup({ catalog, progress }); return b && section('Backup and restore', b); })(),
    catalog && section('Data coverage', coverageSection(catalog)),
    catalog && section('Sources and credits', requiredCredits(catalog), sourcesList(catalog)),
    section('About',
      h('div', { class: 'card prose' },
        h('p', { text: 'atlasVI is an unofficial fan-made companion for tracking GTA VI collectibles. Not affiliated with or endorsed by Rockstar Games or Take-Two Interactive.' }),
        h('p', { text: 'Your progress is stored only in this browser. There are no accounts, no tracking and no ads.' }),
        !storageAvailable() && h('p', { class: 'warn', text: 'This browser is blocking storage, so progress will be lost when you close the page.' }))),
    section('What\'s new', whatsNew()),
    section('Version',
      h('dl', { class: 'card kv' },
        h('dt', { text: 'Version' }), h('dd', { 'data-testid': 'app-version', text: BUILD_INFO.version }),
        h('dt', { text: 'Build' }), h('dd', { text: BUILD_INFO.build }),
        h('dt', { text: 'Environment' }), h('dd', {}, badge(ENV_LABEL[BUILD_INFO.env] || BUILD_INFO.env, BUILD_INFO.env === 'production' ? 'neutral' : 'warn')))));
  el.destroy = install.destroy;
  return el;
}

export function createSettingsView(ctx) {
  const el = renderSettings(ctx);
  return {
    el, key: 'settings', title: 'Settings', destroy: el.destroy,
    update(route) {
      // #/settings?section=sources opens the sources list (linked from detail
      // sheets); ?section=coverage jumps to Data coverage (linked from Home).
      const target = { sources: '#sources', coverage: '#coverage' }[route.query.get('section')];
      const d = target && el.querySelector(target);
      if (!d) return;
      if (d.tagName === 'DETAILS') d.open = true;
      requestAnimationFrame(() => d.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
    },
  };
}
