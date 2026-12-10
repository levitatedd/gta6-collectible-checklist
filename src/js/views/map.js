// Interactive map: Leaflet with a simple (non-geographic) CRS in game metres.
// Markers come only from catalog spawns that have sourced coordinates; spots
// without a position are listed, never guessed. Completion is the same
// progress store the checklist uses, so both stay in sync.
import { h, set, clear } from '../dom.js';
import { icon } from '../ui/icons.js';
import { badge, chip } from '../ui/components.js';
import { itemTitle, displayName, guidesBadge, toggleButton } from '../ui/item.js';
import { openSheet } from '../ui/sheet.js';
import { prefs } from '../prefs.js';
import { BUILD_INFO } from '../build-info.js';
import { toggleWithUndo } from '../actions.js';

let leafletPromise;
const loadLeaflet = () => (leafletPromise ||= import('../../vendor/leaflet/leaflet-src.esm.js'));
let mapDefPromise;
const loadMapDef = () => (mapDefPromise ||= fetch('data/maps/leonida.json', { cache: 'no-cache' }).then((r) => {
  if (!r.ok) throw new Error(`map definition: HTTP ${r.status}`);
  return r.json();
}));

export function mapHref(spawn) {
  return `#/map?spot=${encodeURIComponent(spawn.id)}`;
}

// Leaflet CRS: latLng = [y, x] in metres. pixel = 2^zoom * (a*x + b, c*y + d).
export function createCrs(L, def) {
  const { a, b, c, d } = def.crs;
  return L.extend({}, L.CRS.Simple, { transformation: new L.Transformation(a, b, c, d) });
}

export function mappedSpawns(catalog) {
  const out = [];
  for (const c of catalog.collections) for (const it of c.items) for (const s of it.spawns) if (s.coords?.system === 'leonida-m') out.push(s);
  return out;
}

const mapPrefs = () => ({ hideDone: false, collections: 'all', ...(prefs.get().map || {}) });
const setMapPrefs = (patch) => prefs.update({ map: { ...mapPrefs(), ...patch } });

export function createMapView({ catalog, progress }) {
  const all = mappedSpawns(catalog);
  const totalSpots = catalog.collections.reduce((n, c) => n + c.items.reduce((m, it) => m + it.spawns.length, 0), 0);
  let state = mapPrefs();
  let map = null;
  let L = null;
  const markers = new Map(); // spawn id -> marker
  let selected = null;
  let pendingFocus = null;

  const canvas = h('div', { class: 'map-canvas', id: 'map', role: 'region', 'aria-label': 'Map of Leonida with collectible spots' });
  const status = h('p', { class: 'map-status', 'aria-live': 'polite' });
  const filters = h('div', { class: 'chip-row map-chips', role: 'group', 'aria-label': 'Map filters' });
  const card = h('div', { class: 'map-card', hidden: true, 'aria-live': 'polite' });
  const listPanel = h('div', { class: 'map-list', hidden: true, id: 'map-list' });
  const listBtn = h('button', { type: 'button', class: 'map-fab', 'aria-expanded': 'false', 'aria-controls': 'map-list', onclick: () => toggleList() }, icon('list', { size: 20 }), h('span', { text: 'List' }));
  const notice = h('div', { class: 'map-notice' });

  const visible = (s) => {
    if (state.collections !== 'all' && s.item.collection.id !== state.collections) return false;
    if (state.hideDone && progress.isDone(s.item.id)) return false;
    return true;
  };

  function renderFilters() {
    const doneCount = all.filter((s) => progress.isDone(s.item.id)).length;
    set(filters,
      chip({ label: 'Hide delivered', pressed: state.hideDone, count: doneCount, onClick: () => { state = { ...state, hideDone: !state.hideDone }; setMapPrefs(state); refresh(); } }),
      catalog.collections.length > 1 && chip({ label: 'All', pressed: state.collections === 'all', onClick: () => { state = { ...state, collections: 'all' }; setMapPrefs(state); refresh(); } }),
      ...catalog.collections.map((c) => chip({
        label: c.shortTitle, pressed: state.collections === 'all' || state.collections === c.id,
        count: all.filter((s) => s.item.collection === c).length,
        onClick: () => { state = { ...state, collections: state.collections === c.id && catalog.collections.length > 1 ? 'all' : c.id }; setMapPrefs(state); refresh(); },
      })));
  }

  function markerIcon(s) {
    const done = progress.isDone(s.item.id);
    const cls = ['pin', s.kind === 'primary' ? 'pin-primary' : 'pin-alt', done && 'pin-done', selected === s.id && 'pin-selected'].filter(Boolean).join(' ');
    // divIcon html is a DOM node (no inline styles or innerHTML strings).
    const node = h('span', { class: cls }, h('span', { class: 'pin-dot' }, icon(done ? 'check' : 'car', { size: 16 })));
    return L.divIcon({ className: 'pin-wrap', html: node, iconSize: [44, 44], iconAnchor: [22, 22] });
  }

  function markerLabel(s) {
    const done = progress.isDone(s.item.id);
    return `${displayName(s.item)}, ${s.place}${s.kind === 'primary' ? '' : ' (alternate spot)'}${done ? `, ${s.item.collection.completion.label.toLowerCase()}` : ''}`;
  }

  function refresh() {
    renderFilters();
    if (!map) return;
    let shown = 0;
    for (const s of all) {
      const m = markers.get(s.id);
      if (visible(s)) {
        shown++;
        m.setIcon(markerIcon(s));
        const elm = m.getElement();
        if (elm) { elm.setAttribute('aria-label', markerLabel(s)); elm.setAttribute('role', 'button'); elm.dataset.spot = s.id; }
        if (!map.hasLayer(m)) m.addTo(map);
      } else if (map.hasLayer(m)) {
        m.remove();
        if (selected === s.id) closeCard();
      }
    }
    status.textContent = `${shown} spot${shown === 1 ? '' : 's'} shown · ${all.length} of ${totalSpots} reported spots have a map position`;
    if (!listPanel.hidden) renderList();
    if (selected) renderCard(catalog.spawns.get(selected));
  }

  function select(s, { pan = true } = {}) {
    selected = s.id;
    renderCard(s);
    refresh();
    if (pan && map) centreAboveCard(s, !matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // Keep the selected marker visible above the details card on phones.
  function centreAboveCard(s, animate) {
    const lift = window.innerWidth < 760 ? Math.min(card.offsetHeight || 220, canvas.clientHeight * 0.6) / 2 : 0;
    const pt = map.project([s.coords.y, s.coords.x], map.getZoom()).add([0, lift]);
    map.panTo(map.unproject(pt, map.getZoom()), { animate });
  }

  function closeCard() {
    selected = null;
    card.hidden = true;
    if (map) refresh();
  }

  function renderCard(s) {
    if (!s) return;
    const it = s.item;
    card.hidden = false;
    set(card,
      h('div', { class: 'map-card-head' },
        h('div', { class: 'map-card-title' }, ...itemTitle(it)),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Close', onclick: closeCard }, icon('close'))),
      h('p', { class: 'map-card-place' }, icon('pin', { size: 16 }), h('span', { text: [s.place, s.area].filter(Boolean).join(' · ') })),
      h('div', { class: 'item-tags' },
        s.kind === 'primary' ? badge('Main spot', 'hot') : badge('Alternate'),
        guidesBadge(s),
        s.coords.precision === 'landmark' ? badge('At landmark', 'neutral', `Marker is at ${s.coords.landmark}; the car is nearby`) : null,
        it.spawns.length > 1 ? badge(`${it.spawns.length} spots in total`) : null),
      h('p', { class: 'map-card-hint', text: it.spoiler && !prefs.isRevealed(it.id) ? 'Late-game spoiler. Open details to reveal it.' : s.hint }),
      h('div', { class: 'map-card-actions' },
        toggleButton(it, progress, { compact: false, onToggle: (item) => toggleWithUndo(item, progress) }),
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => openSheet(it, { progress, onToggle: (item) => (item ? toggleWithUndo(item, progress) : refresh()), mapHref: null }) }, 'Details')));
  }

  function renderList() {
    const rows = all.filter(visible).sort((a, b) => displayName(a.item).localeCompare(displayName(b.item)));
    const unmapped = catalog.collections.flatMap((c) => c.items).filter((it) => !it.spawns.some((s) => s.coords));
    set(listPanel,
      h('h2', { class: 'section-title', text: 'Spots on the map' }),
      rows.length ? h('ul', { class: 'map-list-items' }, rows.map((s) => h('li', {},
        h('button', { type: 'button', class: ['map-list-btn', progress.isDone(s.item.id) && 'is-done'], dataset: { spot: s.id }, onclick: () => { toggleList(false); map?.setZoom(Math.max(map.getZoom(), 4), { animate: false }); select(s); } },
          h('span', { class: 'map-list-name', text: displayName(s.item) }),
          h('span', { class: 'map-list-place', text: `${s.place}${s.kind === 'primary' ? '' : ' · alternate'}` }),
          progress.isDone(s.item.id) ? badge(s.item.collection.completion.label, 'good') : null)))) : h('p', { class: 'muted', text: 'No spots match the filters.' }),
      unmapped.length ? h('p', { class: 'fineprint', text: `${unmapped.length} ${unmapped.length === 1 ? 'item has' : 'items have'} no map position yet: ${unmapped.map(displayName).join(', ')}. Their spots are described in the checklist.` }) : null);
  }

  function toggleList(force) {
    const open = force ?? listPanel.hidden;
    listPanel.hidden = !open;
    listBtn.setAttribute('aria-expanded', String(open));
    if (open) renderList();
  }

  async function init() {
    let def;
    try {
      [L, def] = await Promise.all([loadLeaflet(), loadMapDef()]);
    } catch (e) {
      set(canvas, h('div', { class: 'empty map-error' }, h('p', { class: 'empty-title', text: 'The map could not load' }), h('p', { class: 'empty-body', text: 'Check your connection and try again. The checklist still works.' })));
      console.error(e);
      return;
    }
    const crs = createCrs(L, def);
    const bounds = L.latLngBounds(def.bounds);
    map = L.map(canvas, {
      crs, minZoom: def.minZoom, maxZoom: def.maxZoom, zoomSnap: 0.25, zoomDelta: 1, wheelPxPerZoomLevel: 90, maxBounds: bounds.pad(0.25), maxBoundsViscosity: 0.8,
      attributionControl: true, zoomControl: true, keyboard: true, inertia: true, fadeAnimation: false,
    });
    map.attributionControl.setPrefix(false);
    if (BUILD_INFO.mapTiles) {
      L.tileLayer(def.tiles.path, {
        tileSize: def.tiles.tileSize, minZoom: def.minZoom, minNativeZoom: def.tiles.zooms[0], maxNativeZoom: def.maxNativeZoom, maxZoom: def.maxZoom,
        bounds, noWrap: true, keepBuffer: 2, updateWhenIdle: true,
        attribution: '<a href="https://map.gtadb.org" target="_blank" rel="noopener noreferrer">GTADB</a> tiles &amp; landmarks, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · map art © Rockstar Games',
      }).addTo(map);
      canvas.classList.add('has-tiles');
    } else {
      canvas.classList.add('no-tiles');
      set(notice, h('p', { text: 'The base map is not included in this build. Markers are shown on a plain background.' }));
    }
    map.fitBounds(bounds, { animate: false });
    for (const s of all) {
      const m = L.marker([s.coords.y, s.coords.x], { icon: markerIcon(s), keyboard: true, title: '', riseOnHover: true, alt: markerLabel(s) });
      m.on('click', () => select(s, { pan: false }));
      markers.set(s.id, m);
    }
    map.on('click', () => { if (selected) closeCard(); });
    // Keyboard: Enter or Space on a focused marker opens it.
    canvas.addEventListener('keydown', (e) => {
      const spot = e.target.closest?.('.leaflet-marker-icon')?.dataset.spot;
      if (!spot || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      e.stopPropagation();
      select(catalog.spawns.get(spot), { pan: true });
    });
    refresh();
    if (pendingFocus) focusSpot(pendingFocus);
    // The container size settles after layout.
    requestAnimationFrame(() => map?.invalidateSize());
  }

  function focusSpot(id) {
    const s = catalog.spawns.get(id);
    if (!s?.coords) return;
    if (!map) { pendingFocus = id; return; }
    pendingFocus = null;
    if (!visible(s)) { state = { ...state, hideDone: false, collections: 'all' }; setMapPrefs(state); }
    map.setView([s.coords.y, s.coords.x], Math.max(4, map.getZoom()), { animate: false });
    select(s, { pan: false });
    centreAboveCard(s, false);
  }

  const unsub = [progress.subscribe(refresh), prefs.subscribe(() => { if (map) refresh(); })];
  const el = h('div', { class: 'view view-map' },
    h('div', { class: 'map-top' }, filters, status),
    h('div', { class: 'map-wrap' }, canvas, notice, listBtn, listPanel, card));
  renderFilters();
  queueMicrotask(init);

  return {
    el,
    key: 'map',
    title: 'Map',
    fullBleed: true,
    update(route) {
      const spot = route.query.get('spot');
      if (spot) focusSpot(spot);
      else requestAnimationFrame(() => map?.invalidateSize());
    },
    destroy() { unsub.forEach((u) => u()); map?.remove(); map = null; clear(canvas); },
  };
}
