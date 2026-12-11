// Home's "Your Next Adventure" shortcuts and Completionist Stats (#58).
// Pure functions over the catalog and progress, so they are unit tested.
// Everything counts completed item IDs once: spawns, stage ticks and
// required-location ticks never count as items.

// Start of the player's current week: Monday 00:00 in local time.
export function weekStart(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const sinceMonday = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - sinceMonday);
  return d;
}

// Items in `collections` completed since the start of this week. Entries
// without a usable timestamp (e.g. migrated from the oldest format) never count.
export function collectedThisWeek(collections, progress, now = new Date()) {
  const from = weekStart(now).getTime();
  const to = now.getTime();
  let n = 0;
  for (const c of collections) {
    for (const it of c.items) {
      const at = progress.isDone(it.id) ? Date.parse(progress.doneAt(it.id)) : NaN;
      if (Number.isFinite(at) && at >= from && at <= to) n++;
    }
  }
  return n;
}

export const isFinished = (c, progress) => c.items.length > 0 && c.items.every((it) => progress.isDone(it.id));

export function collectionsFinished(collections, progress) {
  const tracked = collections.filter((c) => c.items.length > 0);
  return { done: tracked.filter((c) => isFinished(c, progress)).length, total: tracked.length };
}

// atlasVI tracking milestones (not official game achievements): 10 items,
// then 25, 50, then every 50, capped at the number of tracked items.
export function milestoneSteps(total) {
  const steps = [];
  for (const s of [10, 25, 50]) if (s < total) steps.push(s);
  for (let s = 100; s < total; s += 50) steps.push(s);
  if (total > 0) steps.push(total);
  return steps;
}

// The next milestone after `done`, with the previous one for a progress bar.
// null when nothing is tracked or everything is complete.
export function nextMilestone(done, total) {
  if (!(total > 0) || done >= total) return null;
  const steps = milestoneSteps(total);
  const i = steps.findIndex((s) => s > done);
  return { target: steps[i], from: i > 0 ? steps[i - 1] : 0, left: steps[i] - done, all: steps[i] === total };
}

// Which collection "Continue collecting" opens.
//   continue: the last opened collection, if it's visible and unfinished;
//             otherwise the unfinished collection with the latest completion.
//   start:    a new player (nothing done in visible collections): the first
//             unfinished visible collection in catalog order.
//   next:     the player has progress but the last one is finished or gone:
//             the unfinished collection with the latest completion, else the
//             first unfinished one.
//   null:     every visible collection is finished, or none is visible.
export function continueTarget(collections, progress, lastId = null) {
  const open = collections.filter((c) => c.items.length > 0 && !isFinished(c, progress));
  if (!open.length) return null;
  const last = open.find((c) => c.id === lastId);
  if (last) return { collection: last, reason: 'continue' };
  const latest = (c) => Math.max(-Infinity, ...c.items.map((it) => (progress.isDone(it.id) ? Date.parse(progress.doneAt(it.id)) || 0 : -Infinity)));
  const anyDone = collections.some((c) => c.items.some((it) => progress.isDone(it.id)));
  if (!anyDone) return { collection: open[0], reason: 'start' };
  const started = open.filter((c) => latest(c) > -Infinity).sort((a, b) => latest(b) - latest(a));
  if (started.length) return { collection: started[0], reason: lastId ? 'next' : 'continue' };
  return { collection: open[0], reason: 'next' };
}

// Spots for the Data coverage section in Settings: every reported location,
// and how many of them have a map position.
export function coverage(collections) {
  const rows = collections.map((c) => ({
    collection: c,
    spots: c.items.reduce((n, it) => n + it.spawns.length, 0),
    mapped: c.items.reduce((n, it) => n + it.spawns.filter((s) => s.coords).length, 0),
  }));
  return { rows, spots: rows.reduce((n, r) => n + r.spots, 0), mapped: rows.reduce((n, r) => n + r.mapped, 0) };
}
