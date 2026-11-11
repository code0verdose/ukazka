import { createFrameLoop } from '../inspect/frame-loop.service';
import type { OverlayContext } from '../shell/overlay-context.types';
import { viewportSize } from '../shell/styles.util';
import type { AnchorIndex } from './anchor-index.service';
import type { NotesStore } from './notes.store';
import { pageNotes } from './notes-selectors.util';
import { createPinView, type PinView } from './pin.view';
import { pinPosition, spreadPins } from './pin-layout.util';

/**
 * Pins for the active notes of this page while the mode is on. Pins are created and removed when
 * notes or the mode change; their places are read from the elements every frame, so they stay glued
 * to the content during scrolling, resizing and layout shifts.
 */
export function setupPins(
  ctx: OverlayContext,
  notes: NotesStore,
  anchors: AnchorIndex,
  openThread: (id: number) => void,
): () => void {
  const pins = new Map<number, { view: PinView; note: ReturnType<typeof pageNotes>[number] }>();

  const loop = createFrameLoop(() => {
    // Reads first.
    const viewport = viewportSize();
    const spots: Array<{ id: number; x: number; y: number }> = [];
    for (const [id, entry] of pins) {
      const element = anchors.find(entry.note);
      const position = element ? pinPosition(element.getBoundingClientRect(), viewport) : null;
      if (position) spots.push({ id, ...position });
    }
    const spread = spreadPins(spots);
    // Then writes.
    for (const [id, entry] of pins) entry.view.place(spread.get(id) ?? null);
    return pins.size > 0;
  });

  function reconcile(): void {
    const { mode } = ctx.store.get();
    const { notes: all, path } = notes.store.get();
    const wanted = mode === 'off' ? [] : pageNotes(all, path);
    const ids = new Set(wanted.map((note) => note.id));

    for (const [id, entry] of pins) {
      if (ids.has(id)) continue;
      entry.view.element.remove();
      pins.delete(id);
    }
    for (const note of wanted) {
      const existing = pins.get(note.id);
      if (existing) {
        existing.note = note;
        existing.view.update(note);
        continue;
      }
      const view = createPinView(note, () => openThread(note.id));
      ctx.layers.pins.append(view.element);
      pins.set(note.id, { view, note });
    }
    loop.request();
  }

  const stopStore = ctx.store.subscribe((state, prev) => {
    if (state.mode !== prev.mode) reconcile();
  });
  const stopNotes = notes.store.subscribe(reconcile);
  const stopAnchors = anchors.subscribe(() => loop.request());
  reconcile();

  return () => {
    stopStore();
    stopNotes();
    stopAnchors();
    loop.stop();
    for (const entry of pins.values()) entry.view.element.remove();
    pins.clear();
  };
}
