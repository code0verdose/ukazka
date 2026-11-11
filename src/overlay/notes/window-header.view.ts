import { h } from '../shell/dom.util';
import { CLOSE_ICON, createIcon } from '../shell/icons.util';
import type { AnchorSummary } from './anchor-summary.util';
import { NOTES_STRINGS } from './notes.strings.constant';
import { shortenPlace } from './place-shorten.util';

export interface HeaderOptions {
  summary: AnchorSummary;
  /** Short text before the chip, e.g. the note number. */
  title?: string;
  onClose(): void;
}

/** Top of a dialog: the anchor chip (component or element, file and line) and a close button. */
export function createWindowHeader(options: HeaderOptions): HTMLElement {
  const { summary } = options;
  const chip = h('span', { class: 'uk-chip win-chip' }, [
    h('span', { class: 'uk-mono win-chip-name' }, [summary.name]),
    summary.place
      ? h('span', { class: 'uk-mono uk-dim win-chip-place' }, [shortenPlace(summary.place)])
      : null,
  ]);
  chip.title = summary.place ? `${summary.name} ${summary.place}` : summary.name;

  const close = h('button', { class: 'uk-iconbtn win-close', type: 'button' }, [
    createIcon('close', CLOSE_ICON),
  ]);
  close.setAttribute('aria-label', NOTES_STRINGS.close);
  close.addEventListener('click', options.onClose);

  return h('header', { class: 'win-head' }, [
    options.title ? h('span', { class: 'win-title' }, [options.title]) : null,
    chip,
    close,
  ]);
}
