import { createFrameLoop } from '../inspect/frame-loop.service';
import { h } from '../shell/dom.util';
import type { Box, OverlayContext, Side, Size } from '../shell/overlay-context.types';

export type CloseReason =
  /** Esc, or the close button. */
  | 'dismiss'
  /** The work of the window is finished. */
  | 'done'
  /** Another window took the place. */
  | 'replaced'
  /** The overlay or its mode went away. */
  | 'gone';

export interface WindowSpec {
  /** Accessible name of the dialog. */
  label: string;
  width: number;
  content: readonly HTMLElement[];
  /** Box of the thing the window points at, in viewport coordinates. Read every frame. */
  anchorRect(): Box;
  /** Runs once, after the window left the screen. */
  onClose(reason: CloseReason): void;
}

export interface FloatingWindow {
  readonly element: HTMLElement;
  /** The content changed size: measure again. */
  invalidate(): void;
  close(reason: CloseReason): void;
}

export interface WindowHost {
  open(spec: WindowSpec): FloatingWindow;
  current(): FloatingWindow | null;
  destroy(): void;
}

const DEFAULT_SIDES: readonly Side[] = ['right', 'bottom', 'left', 'top'];
const FOCUSABLE = 'button:not([disabled]), textarea:not([disabled]), [href], input:not([disabled])';

function focusableIn(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => !el.hidden);
}

/**
 * Keeps one dialog on screen at a time, glued to its anchor while the page scrolls. It owns what
 * every dialog shares: role and name, keeping Tab inside, Esc, and giving focus back on close.
 */
export function createWindowHost(ctx: OverlayContext): WindowHost {
  let active: {
    window: FloatingWindow;
    spec: WindowSpec;
    stop(): void;
  } | null = null;

  function open(spec: WindowSpec): FloatingWindow {
    active?.window.close('replaced');

    const card = h('div', { class: 'win-card' }, [...spec.content]);
    const element = h('div', { class: 'win', role: 'dialog', tabindex: '-1' }, [card]);
    element.setAttribute('aria-label', spec.label);
    element.style.width = `${spec.width}px`;
    ctx.layers.popovers.append(element);

    const focused = ctx.root.activeElement ?? document.activeElement;
    const previous = focused instanceof HTMLElement ? focused : null;

    let size: Size = { width: spec.width, height: element.offsetHeight };
    let measured = false;
    let sticky: Side | null = null;
    let written = '';
    let closed = false;

    const measure = () => {
      size = { width: element.offsetWidth || spec.width, height: element.offsetHeight };
      measured = true;
    };

    const loop = createFrameLoop(() => {
      if (!measured) measure();
      const prefer = sticky
        ? [sticky, ...DEFAULT_SIDES.filter((side) => side !== sticky)]
        : DEFAULT_SIDES;
      const placement = ctx.place(spec.anchorRect(), size, prefer, { gap: 8, margin: 8 });
      if (placement.side !== 'inside') sticky = placement.side;
      const next = `translate(${Math.round(placement.x)}px, ${Math.round(placement.y)}px)`;
      if (next !== written) {
        written = next;
        element.style.transform = next;
      }
      return true;
    });
    loop.request();

    const observer =
      typeof ResizeObserver === 'function' ? new ResizeObserver(() => (measured = false)) : null;
    observer?.observe(element);

    element.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab') return;
      const items = focusableIn(element);
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) {
        event.preventDefault();
        return;
      }
      const at = ctx.root.activeElement;
      if (event.shiftKey && (at === first || at === element)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && at === last) {
        event.preventDefault();
        first.focus();
      }
    });

    const floating: FloatingWindow = {
      element,
      invalidate: () => {
        measured = false;
        loop.request();
      },
      close(reason) {
        if (closed) return;
        closed = true;
        loop.stop();
        observer?.disconnect();
        const hadFocus = element.contains(ctx.root.activeElement);
        element.remove();
        if (active?.window === floating) active = null;
        if (reason !== 'replaced' && reason !== 'gone' && hadFocus && previous?.isConnected) {
          previous.focus?.();
        }
        spec.onClose(reason);
      },
    };
    active = { window: floating, spec, stop: () => floating.close('gone') };

    element.focus();
    return floating;
  }

  // Esc closes the window before the inspector gets to clear the selection.
  const stopEscape = ctx.onEscape(() => {
    if (!active) return false;
    active.window.close('dismiss');
    return true;
  }, 10);

  return {
    open,
    current: () => active?.window ?? null,
    destroy() {
      stopEscape();
      active?.stop();
    },
  };
}
