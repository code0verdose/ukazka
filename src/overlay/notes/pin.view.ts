import type { Note } from '../../shared';
import { h } from '../shell/dom.util';
import { createIcon } from '../shell/icons.util';
import { SIZES } from '../shell/metrics.constant';
import { NOTES_STRINGS } from './notes.strings.constant';

export interface PinView {
  readonly element: HTMLButtonElement;
  /** Redraws the face when the status changed. */
  update(note: Note): void;
  /** Moves the pin; null hides it. Writes only when something changed. */
  place(position: { x: number; y: number } | null): void;
}

function face(note: Note): HTMLElement {
  switch (note.status) {
    case 'question':
      return h('span', { class: 'pin-face' }, ['?']);
    case 'review':
      return h('span', { class: 'pin-face' }, [createIcon('check', { size: SIZES.pinIcon })]);
    case 'in_progress':
      return h('span', { class: 'pin-face' }, [
        h('span', { class: 'pin-ring', 'aria-hidden': 'true' }),
        String(note.id),
      ]);
    default:
      return h('span', { class: 'pin-face' }, [String(note.id)]);
  }
}

/** One pin: a 22px circle that tells the status by shape as well as by color. */
export function createPinView(note: Note, onOpen: () => void): PinView {
  const element = h('button', { class: 'pin', type: 'button', hidden: '' });
  element.addEventListener('click', onOpen);

  let status = '';
  let at = 'hidden';

  function update(next: Note): void {
    element.setAttribute(
      'aria-label',
      NOTES_STRINGS.pinLabel(next.id, NOTES_STRINGS.status[next.status]),
    );
    element.dataset.status = next.status;
    if (next.status === status) return;
    status = next.status;
    element.replaceChildren(face(next));
  }
  update(note);

  return {
    element,
    update,
    place(position) {
      const next = position ? `${position.x}|${position.y}` : 'hidden';
      if (next === at) return;
      at = next;
      if (!position) {
        element.hidden = true;
        return;
      }
      element.hidden = false;
      element.style.transform = `translate(${position.x}px, ${position.y}px)`;
    },
  };
}
