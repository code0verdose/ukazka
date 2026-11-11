import { h } from '../shell/dom.util';
import { shortenPlace } from './place-shorten.util';

/** A changed file in an agent's answer: the end of the path on one line, the full path on hover. */
export function createFileItem(file: string): HTMLElement {
  const item = h('li', { class: 'uk-mono file-item' }, [shortenPlace(file)]);
  item.title = file;
  return item;
}
