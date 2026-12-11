// Missables (#29): which items and limited copies the player could lose, from
// the availability metadata in the catalog. Pure, so it is unit tested.
//
// An entry is an item whose own availability has a closing chapter, or one
// location (a copy) with its own window, or anything marked permanently or
// temporarily missable without a window (a choice or one-off event). Items
// that are always obtainable ("missable": "no") are not missables, and an
// open-ended window with unknown missability isn't either.

const window = (av) => av && av.missable !== 'no' && (Number.isInteger(av.untilChapter) || av.missable === 'permanent' || av.missable === 'temporary');

export function missableEntries(collections) {
  const out = [];
  for (const c of collections) {
    for (const item of c.items) {
      const av = item.availability;
      if (window(av)) out.push({ kind: 'item', item, availability: av, spawn: null, othersRemain: false });
      for (const s of item.spawns) {
        if (!window(s.availability)) continue;
        // Reading any copy completes the item, so a copy only matters for
        // missing the item when every other copy is limited too.
        // With locationRule "all" every location is needed, so none can stand in.
        const othersRemain = item.locationRule !== 'all' && item.spawns.some((o) => o !== s && !window(o.availability));
        out.push({ kind: 'location', item, availability: s.availability, spawn: s, othersRemain });
      }
    }
  }
  return out;
}

// Where an entry stands for a player in `chapter` (null when not set).
//   last-chance: closes at the end of this chapter
//   open:        available now, closes in a later chapter
//   closed:      the window has passed (permanent: may be missed; temporary: comes back)
//   later:       opens in a later chapter (names stay hidden by default)
//   event:       missable through a choice or event, not a chapter window
//   unknown:     no chapter set
export function stageOf(entry, chapter) {
  if (!Number.isInteger(chapter)) return Number.isInteger(entry.availability.untilChapter) ? 'unknown' : 'event';
  const { fromChapter: from, untilChapter: until } = entry.availability;
  if (Number.isInteger(from) && from > chapter) return 'later';
  if (!Number.isInteger(until)) return 'event';
  if (until < chapter) return 'closed';
  if (until === chapter) return 'last-chance';
  return 'open';
}

export const STAGE_ORDER = ['last-chance', 'event', 'open', 'closed', 'later', 'unknown'];

export function groupEntries(entries, chapter, { isDone = () => false, hideDone = false } = {}) {
  const groups = Object.fromEntries(STAGE_ORDER.map((k) => [k, []]));
  for (const e of entries) {
    if (hideDone && isDone(e.item.id)) continue;
    groups[stageOf(e, chapter)].push(e);
  }
  const rank = (e) => [e.othersRemain ? 1 : 0, e.availability.missable === 'permanent' ? 0 : e.availability.missable === 'temporary' ? 1 : 2, e.availability.untilChapter ?? 99];
  const cmp = (a, b) => { const x = rank(a); const y = rank(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return a.item.name.localeCompare(b.item.name); };
  for (const k of STAGE_ORDER) groups[k].sort(cmp);
  return groups;
}
