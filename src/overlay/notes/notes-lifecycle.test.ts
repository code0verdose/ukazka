// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addressSettled, fakeTransport, makeNote, mountNotes, tick } from './notes.test-helpers';

let bundle: ReturnType<typeof mountNotes>;

beforeEach(() => {
  document.body.innerHTML = '<div id="target-1"></div><div id="target-2"></div>';
  (window as unknown as { happyDOM: { setURL(u: string): void } }).happyDOM.setURL(
    'http://localhost:5180/',
  );
});

afterEach(() => {
  bundle?.destroy();
});

describe('badge', () => {
  it('counts the active notes of this page and lights the dot for a review anywhere', async () => {
    const transport = fakeTransport([
      makeNote(1, 'open'),
      makeNote(2, 'in_progress'),
      makeNote(3, 'review', '/other'),
      makeNote(4, 'done'),
    ]);
    bundle = mountNotes(transport);
    await tick();
    expect(bundle.badge.get()).toEqual({ count: 2, review: true });

    history.pushState({}, '', '/other');
    await addressSettled();
    expect(bundle.badge.get()).toEqual({ count: 1, review: true });

    transport.emit({
      type: 'upsert',
      note: makeNote(3, 'done', '/other', { updatedAt: '2026-11-11T11:00:00.000Z' }),
    });
    expect(bundle.badge.get()).toEqual({ count: 0, review: false });
  });
});

describe('destroy', () => {
  it('removes everything the module put on the page and lets go of the subscriptions', async () => {
    const pushState = history.pushState;
    const transport = fakeTransport([makeNote(1, 'review')]);
    bundle = mountNotes(transport);
    await tick();
    bundle.ctx.store.set({ panel: 'notes' });
    bundle.ctx.root.querySelector<HTMLButtonElement>('.pin')?.click();
    expect(bundle.ctx.root.querySelectorAll('.pin, .win, .np').length).toBeGreaterThan(2);
    expect(transport.listeners).toBe(1);

    bundle.destroy();

    expect(document.querySelector('ukazka-root')).toBeNull();
    expect(transport.listeners).toBe(0);
    expect(history.pushState).toBe(pushState);
    expect(bundle.ctx.host.style.getPropertyValue('--uk-inset-right')).toBe('0px');
    // Late events are ignored.
    transport.emit({ type: 'upsert', note: makeNote(9) });
    expect(bundle.badge.get().count).toBe(1);
  });

  it('leaving the mode closes the open conversation and the pins', async () => {
    bundle = mountNotes(fakeTransport([makeNote(1, 'review')]));
    await tick();
    bundle.ctx.root.querySelector<HTMLButtonElement>('.pin')?.click();
    bundle.ctx.store.set({ mode: 'off' });
    expect(bundle.ctx.root.querySelectorAll('.pin, [role=dialog]')).toHaveLength(0);
  });
});

describe('mode off', () => {
  it('keeps the count on the button without a stream, then streams while the mode is on', async () => {
    const transport = fakeTransport([makeNote(1, 'open'), makeNote(2, 'review')]);
    bundle = mountNotes(transport);
    bundle.ctx.store.set({ mode: 'off' });
    expect(transport.listeners).toBe(0);
    transport.impl.list = async () => [makeNote(1, 'open'), makeNote(2, 'review'), makeNote(3)];
    document.dispatchEvent(new Event('visibilitychange'));
    await tick();
    expect(transport.listeners).toBe(0);
    expect(bundle.badge.get()).toEqual({ count: 3, review: true });
    bundle.ctx.store.set({ mode: 'inspect' });
    expect(transport.listeners).toBe(1);
  });
});
