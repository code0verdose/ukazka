import type { OverlayContext } from '../shell/overlay-context.types';
import { goDown, goSibling, goUp } from './navigation.util';
import { commitPick } from './pick.util';
import { resolveTarget } from './target.util';

/** Events the page must not see while the developer is picking an element. */
const SWALLOWED = [
  'click',
  'dblclick',
  'auxclick',
  'mousedown',
  'mouseup',
  'pointerdown',
  'pointerup',
  'contextmenu',
  'submit',
] as const;

export interface InspectController {
  /** Resolves the pending pointer position, at most one hit test per frame. Call at frame start. */
  flushPointer(): void;
  destroy(): void;
}

/**
 * Debug mode behavior: swallows page events in the capture phase, tracks the element under the
 * cursor, and moves through the DOM with the keyboard. It only changes `ctx.store`; drawing is done
 * elsewhere.
 */
export function createInspectController(
  ctx: OverlayContext,
  requestFrame: () => void,
): InspectController {
  const { store } = ctx;
  let pending: { x: number; y: number } | null = null;
  /** The element the pointer last resolved to; arrow-key navigation overrides hover until it changes. */
  let pointerTarget: Element | null = null;
  /** Elements passed on the way up, for "down" to retrace. */
  let path: Element[] = [];
  let engaged = false;

  function resetNavigation(): void {
    pending = null;
    pointerTarget = null;
    path = [];
  }

  function flushPointer(): void {
    if (!pending) return;
    const { x, y } = pending;
    pending = null;
    if (store.get().mode !== 'inspect') return;
    const result = resolveTarget(document.elementsFromPoint(x, y), ctx.isOverlayNode);
    // Over the overlay's own interface, or over nothing: the highlight stays where it was.
    if (result.kind !== 'element' || result.element === pointerTarget) return;
    pointerTarget = result.element;
    path = [];
    store.set({ hovered: result.element });
  }

  function onPointerMove(event: PointerEvent): void {
    pending = { x: event.clientX, y: event.clientY };
    requestFrame();
  }

  function onSwallowed(event: Event): void {
    if (ctx.isOverlayNode(event.target as Node | null)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type !== 'click') return;
    const { clientX, clientY } = event as MouseEvent;
    pending = { x: clientX, y: clientY };
    flushPointer();
    const { hovered } = store.get();
    if (hovered) commitPick(ctx, hovered);
  }

  function engage(): void {
    if (engaged) return;
    engaged = true;
    window.addEventListener('pointermove', onPointerMove, { capture: true, passive: true });
    for (const type of SWALLOWED) window.addEventListener(type, onSwallowed, true);
  }

  function disengage(): void {
    if (!engaged) return;
    engaged = false;
    window.removeEventListener('pointermove', onPointerMove, { capture: true });
    for (const type of SWALLOWED) window.removeEventListener(type, onSwallowed, true);
  }

  // --- mode ---------------------------------------------------------------------------------
  function sync(): void {
    const { mode } = store.get();
    if (mode === 'inspect') {
      engage();
    } else {
      disengage();
      resetNavigation();
      // Pause hands the page back: nothing to point at until the developer resumes.
      if (mode === 'paused' && store.get().hovered) store.set({ hovered: null });
    }
  }

  const stopStore = store.subscribe((state, prev) => {
    if (state.mode !== prev.mode) sync();
  });
  sync();

  // --- keyboard -----------------------------------------------------------------------------
  const inspecting = (state: { mode: string }) => state.mode === 'inspect';
  const current = () => store.get().hovered ?? store.get().selected;

  function move(next: Element | null): boolean {
    if (next) store.set({ hovered: next });
    return true;
  }

  function navigate(step: (from: Element) => Element | null): () => boolean | undefined {
    return () => {
      const from = current();
      return from ? move(step(from)) : false;
    };
  }

  const bindings = [
    {
      code: 'ArrowUp',
      run: navigate((from) => {
        const step = goUp(from, path);
        if (!step) return null;
        path = step.path;
        return step.element;
      }),
    },
    {
      code: 'ArrowDown',
      run: navigate((from) => {
        const step = goDown(from, path);
        if (!step) return null;
        path = step.path;
        return step.element;
      }),
    },
    {
      code: 'ArrowLeft',
      run: navigate((from) => {
        path = [];
        return goSibling(from, -1);
      }),
    },
    {
      code: 'ArrowRight',
      run: navigate((from) => {
        path = [];
        return goSibling(from, 1);
      }),
    },
  ];
  for (const binding of bindings) {
    ctx.onDestroy(ctx.keys.add({ ...binding, when: inspecting }));
  }

  ctx.onDestroy(
    ctx.keys.add({
      code: 'Enter',
      when: inspecting,
      run: (event) => {
        // Enter on one of the overlay's own buttons activates that button.
        const origin = event.composedPath()[0];
        if (origin instanceof Element && ctx.isOverlayNode(origin) && origin.closest('button')) {
          return false;
        }
        const target = current();
        if (!target) return false;
        commitPick(ctx, target);
        return true;
      },
    }),
  );

  // --- escape: close window (higher priority, other modules) -> clear selection -> leave -----
  ctx.onDestroy(
    ctx.onEscape(() => {
      const { mode, selected } = store.get();
      if (selected) {
        store.set({ selected: null });
        return true;
      }
      // While paused the page is live, and Esc may belong to a dialog of the page.
      if (mode === 'inspect') {
        store.set({ mode: 'off' });
        return true;
      }
      return false;
    }, 0),
  );

  return {
    flushPointer,
    destroy() {
      stopStore();
      disengage();
    },
  };
}
