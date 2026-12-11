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
import { itemIcon, precisionNote, locationNoun, isExactPosition } from '../catalog/types.js';
import { canGoBack } from '../router.js';
import { pwaState, onPwaChange } from '../pwa.js';
import { DEFAULT_MAP_PREFS, serviceVisible, servesContext, selectAll, toggleCollection } from '../map-filters.js';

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

export function mappedPlaces(catalog) {
  return (catalog.places || []).filter((p) => p.coords?.system === 'leonida-m');
}

const mapPrefs = () => ({ ...DEFAULT_MAP_PREFS, ...(prefs.get().map || {}) });
const setMapPrefs = (patch) => prefs.update({ map: { ...mapPrefs(), ...patch } });

export function createMapView({ catalog, progress }) {
  const allSpawns = mappedSpawns(catalog);
  const places = mappedPlaces(catalog);
  const shownCollections = () => prefs.visibleCollections(catalog);
  const inShown = (s) => shownCollections().includes(s.item.collection);
  let all = allSpawns.filter(inShown);
  const totalSpots = () => shownCollections().reduce((n, c) => n + c.items.reduce((m, it) => m + it.spawns.length, 0), 0);
  let arrivedFromLink = false;
  // Markers at the same position (e.g. two collections at one landmark) fan
  // out around it so each stays tappable. Offsets are in screen pixels.
  const fan = new Map();
  {
    const at = new Map();
    for (const p of [...allSpawns, ...places]) {
      const k = `${Math.round(p.coords.x)},${Math.round(p.coords.y)}`;
      if (!at.has(k)) at.set(k, []);
      at.get(k).push(p.id);
    }
    for (const ids of at.values()) {
      if (ids.length < 2) continue;
      // Radius keeps neighbouring markers about 40px apart.
      const r = ids.length === 2 ? 20 : Math.ceil(20 / Math.sin(Math.PI / ids.length));
      ids.forEach((id, i) => {
        const a = (2 * Math.PI * i) / ids.length - Math.PI / 2;
        fan.set(id, [Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)]);
      });
    }
  }
  const anchor = (id) => { const [dx, dy] = fan.get(id) || [0, 0]; return [22 - dx, 22 - dy]; };
  let state = mapPrefs();
  let map = null;
  let L = null;
  const markers = new Map(); // spawn id -> marker
  let selected = null;
  let pendingFocus = null;

  const canvas = h('div', { class: 'map-canvas', id: 'map', role: 'region', 'aria-label': 'Map of Leonida with collectible spots' });
  const status = h('p', { class: 'map-status', 'aria-live': 'polite' });
  // Two groups: show/hide toggles, then the collection choice with All first.
  const filters = h('div', { class: 'map-chips' });
  const card = h('div', { class: 'map-card', hidden: true, 'aria-live': 'polite' });
  const listPanel = h('div', { class: 'map-list', hidden: true, id: 'map-list' });
  const listBtn = h('button', { type: 'button', class: 'map-fab', 'aria-expanded': 'false', 'aria-controls': 'map-list', onclick: () => toggleList() }, icon('list', { size: 20 }), h('span', { text: 'List' }));
  const notice = h('div', { class: 'map-notice' });

  const shownIds = () => new Set(shownCollections().map((c) => c.id));
  const placeVisible = (p) => serviceVisible(p, { services: state.places, collection: state.collections, shownIds: shownIds() });
  const visible = (s) => {
    if (!inShown(s)) return false;
    if (state.collections !== 'all' && s.item.collection.id !== state.collections) return false;
    if (state.hideDone && progress.isDone(s.item.id)) return false;
    return true;
  };

  function renderFilters() {
    const cols = shownCollections();
    const doneCount = all.filter((s) => progress.isDone(s.item.id)).length;
    const hideLabel = cols.length === 1 ? `Hide ${cols[0].completion.label.toLowerCase()}` : 'Hide completed';
    const save = (next) => { state = next; setMapPrefs(state); refresh(); };
    // Services relevant to what is on screen, whether or not the toggle is on.
    const serviceCount = places.filter((p) => servesContext(p, { collection: state.collections, shownIds: shownIds() })).length;
    const multi = cols.length > 1;
    set(filters,
      h('div', { class: 'chip-row map-toggles', role: 'group', 'aria-label': 'Show on map' },
        chip({ label: hideLabel, pressed: state.hideDone, count: doneCount, variant: 'toggle', onClick: () => save({ ...state, hideDone: !state.hideDone }) }),
        places.length ? chip({
          label: 'Services', pressed: state.places, count: serviceCount, variant: 'toggle', lead: h('span', { class: 'service-swatch', 'aria-hidden': 'true' }, icon('service', { size: 14 })),
          title: 'Non-collectible service locations, like the shops that buy or restore what you collect', onClick: () => save({ ...state, places: !state.places }),
        }) : null),
      h('div', { class: ['map-collections', multi && 'has-all'], role: 'group', 'aria-label': 'Collections on map' },
        multi ? chip({ label: 'All', pressed: state.collections === 'all', variant: 'all', lead: icon('layers', { size: 16 }), ariaLabel: 'All collections', onClick: () => save(selectAll(state)) }) : null,
        h('div', { class: 'chip-row map-collection-chips' },
          ...cols.map((c) => chip({
            label: c.shortTitle, pressed: state.collections === 'all' || state.collections === c.id,
            count: all.filter((s) => s.item.collection === c).length,
            onClick: () => save(toggleCollection(state, c.id, cols.length)),
          })))));
  }

  function markerIcon(s) {
    const done = progress.isDone(s.item.id);
    const under = s.tags?.includes('underwater');
    const cls = ['pin', s.kind === 'alternate' ? 'pin-alt' : 'pin-primary', under && 'pin-underwater', done && 'pin-done', selected === s.id && 'pin-selected'].filter(Boolean).join(' ');
    // divIcon html is a DOM node (no inline styles or innerHTML strings).
    const node = h('span', { class: cls }, h('span', { class: 'pin-dot' }, icon(done ? 'check' : under ? 'dive' : itemIcon(s.item.collection), { size: 16 })));
    return L.divIcon({ className: 'pin-wrap', html: node, iconSize: [44, 44], iconAnchor: anchor(s.id) });
  }

  function markerLabel(s) {
    const done = progress.isDone(s.item.id);
    return `${displayName(s.item)}, ${s.place}${s.kind === 'alternate' ? ' (alternate spot)' : ''}${s.tags?.includes('underwater') ? ', underwater' : ''}${done ? `, ${s.item.collection.completion.label.toLowerCase()}` : ''}`;
  }

  function refresh() {
    renderFilters();
    if (!map) return;
    all = allSpawns.filter(inShown);
    let shown = 0;
    for (const p of places) {
      const m = markers.get(p.id);
      if (placeVisible(p)) {
        m.setIcon(placeIcon(p));
        if (!map.hasLayer(m)) m.addTo(map);
        const elm = m.getElement();
        if (elm) { elm.setAttribute('aria-label', `${p.name} (service, not a collectible)`); elm.setAttribute('role', 'button'); elm.dataset.place = p.id; }
      } else if (map.hasLayer(m)) {
        m.remove();
        if (selected === p.id) closeCard();
      }
    }
    for (const s of allSpawns) {
      if (!all.includes(s)) { const m = markers.get(s.id); if (map.hasLayer(m)) m.remove(); if (selected === s.id) closeCard(); }
    }
    for (const s of all) {
      const m = markers.get(s.id);
      if (visible(s)) {
        shown++;
        m.setIcon(markerIcon(s));
        if (!map.hasLayer(m)) m.addTo(map);
        // The element exists only once the marker is on the map.
        const elm = m.getElement();
        if (elm) { elm.setAttribute('aria-label', markerLabel(s)); elm.setAttribute('role', 'button'); elm.dataset.spot = s.id; }
      } else if (map.hasLayer(m)) {
        m.remove();
        if (selected === s.id) closeCard();
      }
    }
    status.textContent = `${shown} spot${shown === 1 ? '' : 's'} shown · ${all.length} of ${totalSpots()} reported spots have a map position`;
    if (!listPanel.hidden) renderList();
    if (selected) (catalog.spawns.has(selected) ? renderCard(catalog.spawns.get(selected)) : renderPlaceCard(places.find((p) => p.id === selected)));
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

  function selectPlace(p) {
    if (!p) return;
    selected = p.id;
    renderPlaceCard(p);
    refresh();
  }

  function closeCard() {
    selected = null;
    card.hidden = true;
    if (map) refresh();
  }

  function placeIcon(p) {
    const cls = ['pin', 'pin-place', selected === p.id && 'pin-selected'].filter(Boolean).join(' ');
    return L.divIcon({ className: 'pin-wrap', html: h('span', { class: cls }, h('span', { class: 'pin-dot' }, icon('service', { size: 16 }))), iconSize: [44, 44], iconAnchor: anchor(p.id) });
  }

  const backButton = () => (arrivedFromLink && canGoBack()
    ? h('button', { type: 'button', class: 'btn btn-ghost', dataset: { mapBack: '' }, onclick: () => history.back() }, icon('back', { size: 20 }), 'Back')
    : null);

  function renderPlaceCard(p) {
    if (!p) return;
    card.hidden = false;
    set(card,
      h('div', { class: 'map-card-head' },
        h('div', { class: 'map-card-title' }, h('p', { class: 'item-maker', text: p.kind === 'service' ? 'Service' : 'Point of interest' }), h('p', { class: 'item-name', text: p.name })),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Close', onclick: closeCard }, icon('close'))),
      h('p', { class: 'map-card-place' }, icon('pin', { size: 16 }), h('span', { text: [p.area, p.region].filter(Boolean).join(' · ') || 'Area unknown' })),
      h('div', { class: 'item-tags' }, badge('Not a collectible'), !isExactPosition(p.coords) ? badge('Approx. location', 'warn', precisionNote({ coords: p.coords })) : null,
        p.collections.map((id) => catalog.byId.get(id)?.shortTitle).filter(Boolean).map((t) => badge(t))),
      h('p', { class: 'map-card-hint', text: p.hint }),
      backButton() && h('div', { class: 'map-card-actions' }, backButton()));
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
        s.kind === 'primary' ? badge('Main spot', 'hot') : s.kind === 'alternate' ? badge('Alternate') : null,
        s.tags?.includes('underwater') ? badge('Underwater') : null,
        guidesBadge(s),
        it.spawns.length > 1 ? badge(`${it.spawns.length} ${locationNoun(it.collection).many} in total`) : null),
      h('p', { class: ['map-action-note', !isExactPosition(s.coords) && 'is-approx'], dataset: { precision: s.coords.precision } },
        isExactPosition(s.coords) ? badge('Exact location', 'good', precisionNote(s)) : badge('Approx. location', 'warn', precisionNote(s))),
      h('p', { class: 'map-card-hint', text: prefs.hiddenReason(it) === 'chapter' ? 'From a later chapter. Open details to reveal it.' : prefs.isHidden(it) ? 'Late-game spoiler. Open details to reveal it.' : s.hint }),
      h('div', { class: 'map-card-actions' },
        toggleButton(it, progress, { compact: false, onToggle: (item) => toggleWithUndo(item, progress) }),
        backButton() || h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => openSheet(it, { progress, onToggle: (item) => (item ? toggleWithUndo(item, progress) : refresh()), mapHref: null }) }, 'Details')));
  }

  function renderList() {
    const rows = all.filter(visible).sort((a, b) => displayName(a.item).localeCompare(displayName(b.item)));
    const unmapped = shownCollections().flatMap((c) => c.items).filter((it) => !it.spawns.some((s) => s.coords));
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
      showOffline(pwaState());
    } else {
      canvas.classList.add('no-tiles');
      set(notice, h('p', { text: 'The base map is not included in this build. Markers are shown on a plain background.' }));
    }
    map.fitBounds(bounds, { animate: false });
    for (const s of allSpawns) {
      const m = L.marker([s.coords.y, s.coords.x], { icon: markerIcon(s), keyboard: true, title: '', riseOnHover: true, alt: markerLabel(s) });
      m.on('click', () => select(s, { pan: false }));
      markers.set(s.id, m);
    }
    for (const p of places) {
      // Services sit above collectible pins so they stay tappable.
      const m = L.marker([p.coords.y, p.coords.x], { icon: placeIcon(p), keyboard: true, title: '', alt: p.name, zIndexOffset: 1000 });
      m.on('click', () => selectPlace(p));
      markers.set(p.id, m);
    }
    map.on('click', () => { if (selected) closeCard(); });
    // Keyboard: Enter or Space on a focused marker opens it.
    canvas.addEventListener('keydown', (e) => {
      const elm = e.target.closest?.('.leaflet-marker-icon');
      const spot = elm?.dataset.spot;
      const place = elm?.dataset.place;
      if ((!spot && !place) || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      e.stopPropagation();
      if (spot) select(catalog.spawns.get(spot), { pan: true });
      else selectPlace(places.find((p) => p.id === place));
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
    if (!visible(s) && inShown(s)) { state = { ...state, hideDone: false, collections: 'all' }; setMapPrefs(state); }
    map.setView([s.coords.y, s.coords.x], Math.max(4, map.getZoom()), { animate: false });
    select(s, { pan: false });
    centreAboveCard(s, false);
  }

  // Offline (#9): map pieces are saved only for areas viewed before.
  function showOffline(s) {
    if (!canvas.classList.contains('has-tiles')) return;
    notice.classList.toggle('is-bottom', !s.online);
    set(notice, !s.online && h('p', { dataset: { testid: 'map-offline' } }, h('strong', { text: 'Offline. ' }), 'Areas you viewed before still show; others stay blank until you reconnect. Markers and lists work as usual.'));
  }
  const unsub = [progress.subscribe(refresh), prefs.subscribe(() => { if (map) refresh(); }), onPwaChange(showOffline)];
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
      // #/map?show=remaining (Home's "Explore Leonida", #58): uncollected spots in every visible collection.
      if (route.query.get('show') === 'remaining') { state = { ...state, hideDone: true, collections: 'all' }; setMapPrefs(state); refresh(); }
      arrivedFromLink = Boolean(spot) && canGoBack();
      if (spot) focusSpot(spot);
      else requestAnimationFrame(() => map?.invalidateSize());
    },
    destroy() { unsub.forEach((u) => u()); map?.remove(); map = null; clear(canvas); },
  };
}
