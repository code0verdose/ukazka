import { attachKeyboard } from '../shell/keyboard.controller';
import { createOverlayContext } from '../shell/overlay-context.service';
import type { Box } from '../shell/overlay-context.types';
import type { NotesTransport } from '../transport';
import { setupInspect } from './index';

export const transport: NotesTransport = {
  kind: 'http',
  capabilities: { live: false, attachments: false, screenshot: false },
  list: async () => [],
  create: async () => {
    throw new Error('not used in these tests');
  },
  act: async () => {
    throw new Error('not used in these tests');
  },
  subscribe: () => () => {},
  attachmentUrl: (file) => file,
};

export function mountInspect() {
  const bundle = createOverlayContext({ transport });
  attachKeyboard(bundle);
  setupInspect(bundle.ctx);
  return bundle;
}

export function frame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

export function key(code: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true, ...init });
  window.dispatchEvent(event);
  return event;
}

export function move(x = 1, y = 1): void {
  window.dispatchEvent(new MouseEvent('pointermove', { clientX: x, clientY: y, bubbles: true }));
}

/** Gives an element a fixed geometry in the viewport. */
export function setRect(element: Element, box: Box): void {
  element.getBoundingClientRect = () =>
    ({
      ...box,
      left: box.x,
      top: box.y,
      right: box.x + box.width,
      bottom: box.y + box.height,
      toJSON() {},
    }) as DOMRect;
}
