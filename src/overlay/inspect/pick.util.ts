import type { OverlayContext } from '../shell/overlay-context.types';

/** Commits to an element: it becomes the selection and the notes module hears about it. */
export function commitPick(ctx: OverlayContext, element: Element): void {
  ctx.store.set({ selected: element });
  ctx.events.emit('pick', { element });
}
