// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { describeRow } from './layer-row.util';

function el(html: string): Element {
  const host = document.createElement('div');
  host.innerHTML = html;
  return host.firstElementChild as Element;
}

describe('describeRow', () => {
  it('shows the tag and the id', () => {
    expect(describeRow(el('<section id="hero"></section>'), true)).toMatchObject({
      tag: 'section',
      name: '#hero',
    });
  });

  it('shows the first stable class when there is no id', () => {
    expect(describeRow(el('<div class="card wide"></div>'), true)).toMatchObject({
      tag: 'div',
      name: '.card',
    });
  });

  it('has no name for a bare element', () => {
    expect(describeRow(el('<p></p>'), true).name).toBeNull();
  });

  it('takes the start of the text of a leaf', () => {
    const leaf = el('<p>  Hello\n   brave  world </p>');
    expect(describeRow(leaf, true).text).toBe('Hello brave world');
  });

  it('shortens long text', () => {
    const text = describeRow(el(`<p>${'word '.repeat(40)}</p>`), true).text ?? '';
    expect(text.length).toBeLessThanOrEqual(49);
    expect(text.endsWith('…')).toBe(true);
  });

  it('skips blank text nodes and reads only text directly inside', () => {
    expect(describeRow(el('<p>  <b>x</b>after</p>'), true).text).toBe('after');
  });

  it('shows no text for a node that has children rows', () => {
    expect(describeRow(el('<p>text<b></b></p>'), false).text).toBeNull();
  });

  it('has no text when empty', () => {
    expect(describeRow(el('<p></p>'), true).text).toBeNull();
  });

  it('names a component only on the element that roots it', () => {
    expect(describeRow(el('<div></div>'), true).component).toBeNull();
  });
});
