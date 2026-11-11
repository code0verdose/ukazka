import { type Corner, nearestCorner } from './dock-position.util';
import { DRAG_THRESHOLD, SNAP_DURATION } from './shell.constant';
import { viewportSize } from './styles.util';

interface DragOptions {
  /** The element a press starts the drag on. A press that does not move stays a normal click. */
  handle: HTMLElement;
  /** The element that moves. */
  dock: HTMLElement;
  onDrop(corner: Corner): void;
}

function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Moves the dock with `transform` while dragging, then snaps it to the nearest corner. */
export function attachDrag({ handle, dock, onDrop }: DragOptions): () => void {
  let press: { id: number; x: number; y: number; rect: DOMRect } | null = null;
  let dragging = false;
  let swallowClick = false;
  let frame = 0;
  let dx = 0;
  let dy = 0;

  function paint(): void {
    frame = 0;
    dock.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  function snap(rect: DOMRect): void {
    const corner = nearestCorner(
      { x: rect.x + rect.width / 2 + dx, y: rect.y + rect.height / 2 + dy },
      viewportSize(),
    );
    const before = dock.getBoundingClientRect();
    dock.style.transform = '';
    dock.setAttribute('data-corner', corner);
    const after = dock.getBoundingClientRect();
    if (typeof dock.animate === 'function' && !prefersReducedMotion()) {
      dock.animate(
        [
          { transform: `translate(${before.x - after.x}px, ${before.y - after.y}px)` },
          { transform: 'translate(0, 0)' },
        ],
        { duration: SNAP_DURATION, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
      );
    }
    onDrop(corner);
  }

  function release(): void {
    if (!press) return;
    const { rect, id } = press;
    press = null;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    try {
      handle.releasePointerCapture(id);
    } catch {
      // The capture may already be gone.
    }
    if (!dragging) return;
    dragging = false;
    dock.removeAttribute('data-dragging');
    swallowClick = true;
    setTimeout(() => {
      swallowClick = false;
    }, 0);
    snap(rect);
  }

  function onDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    press = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      rect: dock.getBoundingClientRect(),
    };
    dx = 0;
    dy = 0;
    try {
      handle.setPointerCapture(event.pointerId);
    } catch {
      // Not supported everywhere; the drag still works while the pointer stays over the handle.
    }
  }

  function onMove(event: PointerEvent): void {
    if (!press || event.pointerId !== press.id) return;
    dx = event.clientX - press.x;
    dy = event.clientY - press.y;
    if (!dragging) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      dragging = true;
      dock.setAttribute('data-dragging', '');
    }
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function onClick(event: MouseEvent): void {
    if (!swallowClick) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  handle.addEventListener('pointerdown', onDown);
  handle.addEventListener('pointermove', onMove);
  handle.addEventListener('pointerup', release);
  handle.addEventListener('pointercancel', release);
  handle.addEventListener('click', onClick, true);

  return () => {
    handle.removeEventListener('pointerdown', onDown);
    handle.removeEventListener('pointermove', onMove);
    handle.removeEventListener('pointerup', release);
    handle.removeEventListener('pointercancel', release);
    handle.removeEventListener('click', onClick, true);
    if (frame) cancelAnimationFrame(frame);
  };
}
