// Original line icons (24px grid, stroke-based). Decorative by default.
import { svg } from '../dom.js';

const PATHS = {
  home: ['M3 11.5 12 4l9 7.5', 'M5.5 10v9.5h5v-5h3v5h5V10'],
  list: ['M9 6.5h11', 'M9 12h11', 'M9 17.5h11', 'M4 6.5h.01', 'M4 12h.01', 'M4 17.5h.01'],
  map: ['M9 4.5 3.5 6.5v13l5.5-2 6 2 5.5-2v-13l-5.5 2-6-2Z', 'M9 4.5v13', 'M15 6.5v13'],
  settings: ['M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z', 'M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.6-2-3.4-2.4.9a7.5 7.5 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.4A7.5 7.5 0 0 0 7 6.4l-2.4-.9-2 3.4 2 1.6a7.6 7.6 0 0 0 0 3l-2 1.6 2 3.4 2.4-.9a7.5 7.5 0 0 0 2.6 1.5l.4 2.4h4l.4-2.4a7.5 7.5 0 0 0 2.6-1.5l2.4.9 2-3.4-2-1.6Z'],
  search: ['M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Z', 'm15.5 15.5 4.5 4.5'],
  check: ['m5 12.5 4.5 4.5L19 7.5'],
  close: ['M6 6l12 12', 'M18 6 6 18'],
  back: ['M15 5l-7 7 7 7'],
  chevron: ['m9 5 7 7-7 7'],
  pin: ['M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z', 'M12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z'],
  car: ['M4 15.5v-3.2l1.8-4.6A2 2 0 0 1 7.7 6.5h8.6a2 2 0 0 1 1.9 1.2l1.8 4.6v3.2', 'M3 15.5h18v2.5H3z', 'M6.5 18v1.5', 'M17.5 18v1.5', 'M4.5 12.5h15'],
  info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 11v5', 'M12 7.5h.01'],
  link: ['M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1', 'M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1'],
  eye: ['M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z', 'M12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6Z'],
  filter: ['M4 6h16', 'M7 12h10', 'M10 18h4'],
  undo: ['M9 14 4 9l5-5', 'M4 9h10.5a5.5 5.5 0 0 1 0 11H11'],
  layers: ['m12 3 9 5-9 5-9-5 9-5Z', 'm3 13 9 5 9-5'],
  watch: ['M12 17.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11Z', 'M12 9.5V12l1.6 1.2', 'M9 7.2 9.6 3h4.8l.6 4.2', 'M9 16.8l.6 4.2h4.8l.6-4.2'],
  music: ['M9 18V6l10-2v12', 'M6.5 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z', 'M16.5 18.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z'],
  book: ['M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5v-13Z', 'M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5v-13Z'],
  treasure: ['M3.5 10.5h17v9h-17z', 'M3.5 10.5a8.5 5 0 0 1 17 0', 'M3.5 14h17', 'M11 12.5h2v3h-2z'],
  dive: ['M3 8c2-1.4 3.5-1.4 5.5 0s3.5 1.4 5.5 0 3.5-1.4 5.5 0', 'M12 11v7', 'm8.5 15 3.5 3.5 3.5-3.5', 'M5 21h14'],
  poster: ['M5.5 3.5h13v17h-13z', 'M8.5 7h7', 'M8.5 10.5h7', 'M8.5 14l2.5-2 2 1.5 2.5-2.5v5.5h-7z'],
  external: ['M14 4.5h5.5V10', 'M19.5 4.5 11 13', 'M17 14v5.5H4.5V7H10'],
  target: ['M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z', 'M12 2v4', 'M12 18v4', 'M2 12h4', 'M18 12h4'],
};

export function icon(name, { size = 24, label } = {}) {
  const el = svg('svg', {
    viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor',
    'stroke-width': 1.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: `icon icon-${name}`,
    'aria-hidden': label ? null : 'true', role: label ? 'img' : null, 'aria-label': label || null, focusable: 'false',
  }, ...(PATHS[name] || []).map((d) => svg('path', { d })));
  return el;
}

// The app mark: an original sunset-over-water emblem (not a game logo).
export function brandMark(size = 32) {
  return svg('svg', { viewBox: '0 0 32 32', width: size, height: size, class: 'brand-mark', 'aria-hidden': 'true', focusable: 'false' },
    svg('defs', {},
      svg('linearGradient', { id: 'bm-sun', x1: '0', y1: '0', x2: '0', y2: '1' },
        svg('stop', { offset: '0', 'stop-color': '#ffd36e' }),
        svg('stop', { offset: '.55', 'stop-color': '#ff6f61' }),
        svg('stop', { offset: '1', 'stop-color': '#ff2d95' }))),
    svg('rect', { x: 1, y: 1, width: 30, height: 30, rx: 9, fill: '#1a0f2e' }),
    svg('circle', { cx: 16, cy: 17, r: 9, fill: 'url(#bm-sun)' }),
    svg('rect', { x: 5, y: 18.5, width: 22, height: 1.6, fill: '#1a0f2e' }),
    svg('rect', { x: 5, y: 21.5, width: 22, height: 1.6, fill: '#1a0f2e' }),
    svg('rect', { x: 5, y: 24.5, width: 22, height: 6, fill: '#1a0f2e' }),
    svg('path', { d: 'M4 25.5c3-1.4 5-1.4 8 0s5 1.4 8 0 5-1.4 8 0', stroke: '#2fe6d6', 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round' }));
}
