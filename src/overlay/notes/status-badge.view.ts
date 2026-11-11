import type { NoteStatus } from '../../shared';
import { h } from '../shell/dom.util';
import { createIcon } from '../shell/icons.util';
import { NOTES_STRINGS } from './notes.strings.constant';

function glyph(status: NoteStatus): HTMLElement | SVGSVGElement | string {
  switch (status) {
    case 'question':
      return '?';
    case 'review':
    case 'done':
      return createIcon('check');
    case 'dismissed':
      return createIcon('close');
    default:
      return '';
  }
}

/**
 * Status as a shape plus a word, so it never depends on color alone: a dot, a ring, a question
 * mark, a check or a cross, followed by the label.
 */
export function createStatusBadge(status: NoteStatus): HTMLElement {
  const badge = h('span', { class: 'st', 'data-status': status }, [
    h('span', { class: 'st-icon', 'aria-hidden': 'true' }, [glyph(status)]),
    h('span', { class: 'st-label' }, [NOTES_STRINGS.status[status]]),
  ]);
  return badge;
}
