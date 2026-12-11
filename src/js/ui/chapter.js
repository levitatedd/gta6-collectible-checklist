// Chapter picker shared by Settings (spoiler protection, #6) and the
// Missables view (#29). Stores the player's current chapter in prefs.
import { h } from '../dom.js';
import { prefs } from '../prefs.js';
import { maxChapter } from '../catalog/types.js';

export function chapterSelect(catalog, { id = 'chapter' } = {}) {
  const max = Math.max(maxChapter(catalog), prefs.get().chapter || 0);
  if (!max) return null;
  const sel = h('select', {
    class: 'select', id, 'aria-label': 'Your current chapter',
    onchange: (e) => prefs.update({ chapter: e.target.value === '' ? null : Number(e.target.value) }),
  },
  h('option', { value: '', text: 'Not set' }),
  ...Array.from({ length: max }, (_, i) => h('option', { value: String(i + 1), text: `Chapter ${i + 1}` })));
  sel.value = prefs.get().chapter == null ? '' : String(prefs.get().chapter);
  return sel;
}
