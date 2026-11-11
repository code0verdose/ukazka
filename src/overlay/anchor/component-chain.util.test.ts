// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { componentChain } from './component-chain.util';

interface FakeFiber {
  type: unknown;
  return: FakeFiber | null;
}

const KEY = '__reactFiber$test123';

function fiber(type: unknown, parent: FakeFiber | null = null): FakeFiber {
  return { type, return: parent };
}

function elementWith(host: FakeFiber | unknown, key = KEY): Element {
  const el = document.createElement('div');
  Object.defineProperty(el, key, { value: host, configurable: true });
  return el;
}

function named(name: string): () => void {
  const fn = () => {};
  Object.defineProperty(fn, 'name', { value: name });
  return fn;
}

describe('componentChain', () => {
  it('returns an empty list for a page without React', () => {
    expect(componentChain(document.createElement('div'))).toEqual([]);
  });

  it('lists function components nearest first and skips hosts', () => {
    const app = fiber(named('App'));
    const card = fiber(named('Card'), app);
    const hostDiv = fiber('div', card);
    const hostSpan = fiber('span', hostDiv);
    expect(componentChain(elementWith(hostSpan))).toEqual(['Card', 'App']);
  });

  it('prefers displayName over name', () => {
    const type = Object.assign(named('inner'), { displayName: 'Pretty' });
    expect(componentChain(elementWith(fiber('div', fiber(type))))).toEqual(['Pretty']);
  });

  it('understands forwardRef', () => {
    const forwarded = {
      $$typeof: Symbol.for('react.forward_ref'),
      render: named('FancyInput'),
    };
    expect(componentChain(elementWith(fiber('input', fiber(forwarded))))).toEqual(['FancyInput']);
  });

  it('understands forwardRef with its own displayName', () => {
    const forwarded = {
      $$typeof: Symbol.for('react.forward_ref'),
      displayName: 'Labelled',
      render: named('render'),
    };
    expect(componentChain(elementWith(fiber('input', fiber(forwarded))))).toEqual(['Labelled']);
  });

  it('understands memo, including memo around forwardRef', () => {
    const memoFn = { $$typeof: Symbol.for('react.memo'), type: named('Row') };
    const memoForward = {
      $$typeof: Symbol.for('react.memo'),
      type: { $$typeof: Symbol.for('react.forward_ref'), render: named('Cell') },
    };
    const chain = fiber(memoForward, fiber(memoFn));
    expect(componentChain(elementWith(fiber('td', chain)))).toEqual(['Cell', 'Row']);
  });

  it('skips providers, consumers, fragments, lazy and unnamed components', () => {
    const app = fiber(named('App'));
    const provider = fiber({ $$typeof: Symbol.for('react.provider'), _context: {} }, app);
    const context = fiber(
      { $$typeof: Symbol.for('react.context'), displayName: 'Theme' },
      provider,
    );
    const consumer = fiber({ $$typeof: Symbol.for('react.consumer') }, context);
    const fragment = fiber(Symbol.for('react.fragment'), consumer);
    const lazy = fiber({ $$typeof: Symbol.for('react.lazy') }, fragment);
    const anonymous = fiber(() => {}, lazy);
    const empty = fiber(named(''), anonymous);
    const nullType = fiber(null, empty);
    expect(componentChain(elementWith(fiber('p', nullType)))).toEqual(['App']);
  });

  it('drops wrapper providers from the tail only', () => {
    const theme = fiber(named('ThemeProvider'));
    const mantine = fiber(named('MantineProvider'), theme);
    const app = fiber(named('App'), mantine);
    const inner = fiber(named('DataProvider'), app);
    const card = fiber(named('Card'), inner);
    expect(componentChain(elementWith(fiber('p', card)))).toEqual(['Card', 'DataProvider', 'App']);
  });

  it('gives an empty chain when everything is a provider', () => {
    const only = fiber(named('RouterProvider'));
    expect(componentChain(elementWith(fiber('p', only)))).toEqual([]);
  });

  it('collapses consecutive duplicates only', () => {
    const a1 = fiber(named('A'));
    const b = fiber(named('B'), a1);
    const a2 = fiber(named('A'), b);
    const a3 = fiber(named('A'), a2);
    expect(componentChain(elementWith(fiber('p', a3)))).toEqual(['A', 'B', 'A']);
  });

  it('caps the chain at eight names', () => {
    let top: FakeFiber | null = null;
    for (let i = 0; i < 20; i++) top = fiber(named(`C${i}`), top);
    const chain = componentChain(elementWith(fiber('p', top)));
    expect(chain).toHaveLength(8);
    expect(chain[0]).toBe('C19');
  });

  it('works with the React 17+ key and the older internal instance key', () => {
    const legacy = elementWith(fiber('p', fiber(named('Old'))), '__reactInternalInstance$abc');
    expect(componentChain(legacy)).toEqual(['Old']);
  });

  it('survives garbage without throwing', () => {
    expect(componentChain(elementWith(null))).toEqual([]);
    expect(componentChain(elementWith('text'))).toEqual([]);
    expect(componentChain(elementWith({ return: 5 }))).toEqual([]);
    expect(
      componentChain(elementWith({ type: 1, return: { type: {}, return: undefined } })),
    ).toEqual([]);
  });

  it('survives getters that throw', () => {
    const hostile = {
      get type(): unknown {
        throw new Error('boom');
      },
      return: null,
    };
    expect(componentChain(elementWith(hostile))).toEqual([]);
    const partial = fiber('div', fiber(named('Kept'), hostile as unknown as FakeFiber));
    expect(componentChain(elementWith(partial))).toEqual(['Kept']);
  });

  it('stops on a cyclic return chain', () => {
    const a = fiber(named('A'));
    const b = fiber(named('B'), a);
    a.return = b;
    expect(componentChain(elementWith(b))).toEqual(['B', 'A']);
  });
});
