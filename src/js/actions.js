// Completion with undo, shared by every view so the behaviour is identical.
import { toast } from './ui/toast.js';
import { displayName } from './ui/item.js';

export function toggleWithUndo(item, progress) {
  if (!item) return;
  const before = progress.isDone(item.id);
  if (!progress.set(item.id, !before)) {
    toast('Progress is read-only: it was saved by a newer version of the app. Reload to update.');
    return;
  }
  const c = item.collection.completion;
  const name = displayName(item);
  const msg = before ? `${name}: ${c.label.toLowerCase()} mark removed` : `${name} marked ${c.label.toLowerCase()}`;
  toast(progress.saveOk ? msg : `${msg}, but this browser could not save it`, {
    actionLabel: 'Undo',
    onAction: () => progress.set(item.id, before),
  });
}
