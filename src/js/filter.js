// Search and filtering for a collection's items. Pure, so it is unit tested.

export const normalize = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Text a search can match. Spoiler items only match on non-revealing text
// until the player reveals them.
export function searchText(item, revealed) {
  const parts = item.spawns.flatMap((s) => [s.place, s.area, s.region, s.hint]);
  // `revealed` is false for anything the player has hidden: story spoilers
  // and, with a chapter set, items from later chapters.
  if (revealed) parts.push(item.name, item.manufacturer, item.subtitle, item.acquisition?.text);
  return normalize(parts.filter(Boolean).join(' '));
}

export function areasOf(items) {
  const counts = new Map();
  for (const it of items) for (const a of new Set(it.spawns.map((s) => s.area).filter(Boolean))) counts.set(a, (counts.get(a) || 0) + 1);
  return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([area, count]) => ({ area, count }));
}

export function filterItems(items, f, { isDone, isRevealed = () => true } = {}) {
  const words = normalize(f.q).split(' ').filter(Boolean);
  return items.filter((it) => {
    const done = isDone(it.id);
    if (f.status === 'remaining' && done) return false;
    if (f.status === 'done' && !done) return false;
    if (f.group && f.group !== 'all' && it.group !== f.group) return false;
    if (f.area && f.area !== 'all' && !it.spawns.some((s) => s.area === f.area)) return false;
    if (words.length) {
      const text = searchText(it, isRevealed(it.id));
      if (!words.every((w) => text.includes(w))) return false;
    }
    return true;
  });
}

export function statusCounts(items, isDone) {
  const done = items.filter((it) => isDone(it.id)).length;
  return { all: items.length, done, remaining: items.length - done };
}
