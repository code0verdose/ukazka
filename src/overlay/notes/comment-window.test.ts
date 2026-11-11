// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NotesTransportError } from '../transport';
import { NOTES_STRINGS } from './notes.strings.constant';
import {
  eventually,
  type FakeTransport,
  fakeTransport,
  makeNote,
  mountNotes,
  press,
  tick,
} from './notes.test-helpers';

let bundle: ReturnType<typeof mountNotes>;
let transport: FakeTransport;
let target: HTMLElement;

const root = () => bundle.ctx.root;
const dialog = () => root().querySelector<HTMLElement>('[role=dialog]');
const field = () => root().querySelector<HTMLTextAreaElement>('textarea');
const state = () => bundle.ctx.store.get();

function pick(element: Element = target): void {
  bundle.ctx.store.set({ selected: element });
  bundle.ctx.events.emit('pick', { element });
}

function type(text: string): void {
  const input = field() as HTMLTextAreaElement;
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

beforeEach(() => {
  document.body.innerHTML =
    '<main><div id="target" class="card">Price</div><p id="other">x</p></main>';
  target = document.getElementById('target') as HTMLElement;
  transport = fakeTransport();
  bundle = mountNotes(transport);
});

afterEach(() => {
  bundle.destroy();
});

describe('opening', () => {
  it('opens a named dialog with the anchor chip and a focused field', () => {
    pick();
    expect(dialog()?.getAttribute('aria-label')).toBe(NOTES_STRINGS.commentDialog);
    expect(root().querySelector('.win-chip')?.textContent).toContain('div#target');
    expect(root().activeElement).toBe(field());
    expect(dialog()?.parentElement).toBe(bundle.ctx.layers.popovers);
  });

  it('picking another element replaces the dialog', () => {
    pick();
    pick(document.getElementById('other') as HTMLElement);
    expect(root().querySelectorAll('[role=dialog]')).toHaveLength(1);
    expect(root().querySelector('.win-chip')?.textContent).toContain('p#other');
    expect(state().selected?.id).toBe('other');
  });

  it('closes when the selection goes away', () => {
    pick();
    bundle.ctx.store.set({ selected: null });
    expect(dialog()).toBeNull();
  });
});

describe('sending', () => {
  it('Enter creates the note with the page, viewport and anchor, then closes and clears the selection', async () => {
    let received: unknown;
    transport.impl.create = async (input) => {
      received = input;
      return makeNote(1);
    };
    pick();
    type('Too much space');
    press('Enter', field() as HTMLElement, { key: 'Enter' });
    await tick();

    expect(received).toMatchObject({
      text: 'Too much space',
      page: { path: location.pathname, url: location.href },
      viewport: { width: window.innerWidth, height: window.innerHeight },
      anchor: { tag: 'div', id: 'target' },
    });
    expect(received).not.toHaveProperty('attachments');
    expect(dialog()).toBeNull();
    expect(state().selected).toBeNull();
  });

  it('puts the created note into the list at once', async () => {
    transport.impl.create = async () => makeNote(7);
    pick();
    type('hi');
    press('Enter', field() as HTMLElement, { key: 'Enter' });
    await tick();
    const badge = bundle.badge.get();
    expect(badge.count).toBe(1);
  });

  it('keeps the window, the text and the selection when the server is down', async () => {
    transport.impl.create = async () => {
      throw new NotesTransportError('network', 'down');
    };
    pick();
    type('keep me');
    press('Enter', field() as HTMLElement, { key: 'Enter' });
    await tick();
    expect(dialog()).not.toBeNull();
    expect(field()?.value).toBe('keep me');
    expect(root().querySelector('.cmp-msg')?.textContent).toBe(NOTES_STRINGS.errors.network);
    expect(state().selected).toBe(target);
  });

  it('sends once even when Enter is pressed twice', async () => {
    let calls = 0;
    transport.impl.create = async () => {
      calls++;
      return makeNote(1);
    };
    pick();
    type('x');
    press('Enter', field() as HTMLElement, { key: 'Enter' });
    press('Enter', field() as HTMLElement, { key: 'Enter' });
    await tick();
    expect(calls).toBe(1);
  });

  it('sends pasted pictures as attachments', async () => {
    let received: { attachments?: unknown } = {};
    transport.impl.create = async (input) => {
      received = input;
      return makeNote(1);
    };
    pick();
    type('look');
    const paste = new Event('paste', { bubbles: true, cancelable: true });
    const file = new File([new Uint8Array(4)], 'a.png', { type: 'image/png' });
    Object.defineProperty(paste, 'clipboardData', {
      value: { items: [{ kind: 'file', type: 'image/png', getAsFile: () => file }] },
    });
    field()?.dispatchEvent(paste);
    await eventually(() => expect(root().querySelectorAll('.cmp-tray li')).toHaveLength(1));
    press('Enter', field() as HTMLElement, { key: 'Enter' });
    await eventually(() =>
      expect(received.attachments).toEqual([{ mime: 'image/png', dataBase64: 'AAAAAA==' }]),
    );
  });

  it('does not take pictures when the transport has no attachments', () => {
    bundle.destroy();
    bundle = mountNotes(fakeTransport([], false));
    pick();
    const paste = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(paste, 'clipboardData', {
      value: {
        items: [{ kind: 'file', type: 'image/png', getAsFile: () => new File([], 'a.png') }],
      },
    });
    field()?.dispatchEvent(paste);
    expect(paste.defaultPrevented).toBe(false);
  });
});

describe('cancelling', () => {
  it('Esc in the field closes the window and clears the selection, but stays in the mode', () => {
    pick();
    press('Escape', field() as HTMLElement);
    expect(dialog()).toBeNull();
    expect(state().selected).toBeNull();
    expect(state().mode).toBe('inspect');
  });

  it('Esc on a button closes the window before the inspector reacts', () => {
    pick();
    const close = root().querySelector<HTMLElement>('.win-close') as HTMLElement;
    close.focus();
    press('Escape', close);
    expect(dialog()).toBeNull();
    expect(state().mode).toBe('inspect');
    press('Escape');
    expect(state().mode).toBe('off');
  });

  it('the close button cancels', () => {
    pick();
    root().querySelector<HTMLButtonElement>('.win-close')?.click();
    expect(dialog()).toBeNull();
    expect(state().selected).toBeNull();
  });

  it('is gone when the mode is turned off', () => {
    pick();
    bundle.ctx.store.set({ mode: 'off' });
    expect(dialog()).toBeNull();
  });

  it('keeps Tab inside the dialog', () => {
    pick();
    const buttons = root().querySelectorAll<HTMLElement>('.win button');
    const last = buttons[buttons.length - 1] as HTMLElement;
    last.focus();
    const event = press('Tab', last, { key: 'Tab' });
    expect(event.defaultPrevented).toBe(true);
    expect(root().activeElement).toBe(root().querySelector('.win-close'));
  });
});
