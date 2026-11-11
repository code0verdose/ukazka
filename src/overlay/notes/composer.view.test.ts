// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LIMITS } from '../../shared';
import { type Composer, type ComposerOptions, createComposer } from './composer.view';
import { NOTES_STRINGS } from './notes.strings.constant';
import { eventually, tick } from './notes.test-helpers';

let composer: Composer | null = null;

function mount(overrides: Partial<ComposerOptions> = {}): Composer {
  composer = createComposer({
    fieldLabel: 'field',
    placeholder: 'ph',
    submitLabel: 'Go',
    allowImages: true,
    onSubmit: async () => {},
    ...overrides,
  });
  document.body.append(composer.element);
  return composer;
}

afterEach(() => {
  composer?.destroy();
  composer?.element.remove();
  composer = null;
});

const field = () => document.querySelector('textarea') as HTMLTextAreaElement;
const message = () => document.querySelector('.cmp-msg') as HTMLElement;
const submitButton = () => document.querySelector('button[type=submit]') as HTMLButtonElement;

function type(text: string): void {
  field().value = text;
  field().dispatchEvent(new Event('input', { bubbles: true }));
}

function press(key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  field().dispatchEvent(event);
  return event;
}

function paste(...files: File[]): Event {
  const event = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', {
    value: {
      items: files.map((file) => ({ kind: 'file', type: file.type, getAsFile: () => file })),
    },
  });
  field().dispatchEvent(event);
  return event;
}

const png = (name = 'a.png', size = 4) =>
  new File([new Uint8Array(size)], name, { type: 'image/png' });

describe('sending', () => {
  it('Enter sends the trimmed text', async () => {
    const onSubmit = vi.fn(async () => {});
    mount({ onSubmit });
    type('  hello  ');
    expect(press('Enter').defaultPrevented).toBe(true);
    await tick();
    expect(onSubmit).toHaveBeenCalledWith({ text: 'hello', attachments: [] });
  });

  it('Shift+Enter leaves the line break to the field', () => {
    const onSubmit = vi.fn(async () => {});
    mount({ onSubmit });
    type('a');
    expect(press('Enter', { shiftKey: true }).defaultPrevented).toBe(false);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('Enter during IME composition does not send', () => {
    const onSubmit = vi.fn(async () => {});
    mount({ onSubmit });
    type('a');
    press('Enter', { isComposing: true });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('the button sends too', async () => {
    const onSubmit = vi.fn(async () => {});
    mount({ onSubmit });
    type('hi');
    submitButton().click();
    await tick();
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('asks for text instead of sending an empty message', async () => {
    const onSubmit = vi.fn(async () => {});
    mount({ onSubmit });
    type('   ');
    press('Enter');
    await tick();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(message().textContent).toBe(NOTES_STRINGS.textRequired);
    expect(message().hidden).toBe(false);
  });

  it('cannot be sent twice while the first send runs', async () => {
    let finish: () => void = () => {};
    const onSubmit = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    mount({ onSubmit });
    type('hello');
    press('Enter');
    press('Enter');
    submitButton().click();
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(submitButton().disabled).toBe(true);
    expect(submitButton().textContent).toBe(NOTES_STRINGS.sending);
    finish();
    await tick();
  });

  it('keeps the text and the pictures and shows the error when sending fails', async () => {
    const onSubmit = vi.fn(async () => {
      throw new Error('down');
    });
    mount({ onSubmit });
    type('hello');
    paste(png());
    await eventually(() => expect(document.querySelectorAll('.cmp-tray li')).toHaveLength(1));
    press('Enter');
    await eventually(() => expect(message().textContent).toBe(NOTES_STRINGS.errors.generic));
    expect(field().value).toBe('hello');
    expect(document.querySelectorAll('.cmp-tray li')).toHaveLength(1);
    expect(message().textContent).toBe(NOTES_STRINGS.errors.generic);
    expect(message().getAttribute('role')).toBe('alert');
    expect(submitButton().disabled).toBe(false);
    expect(submitButton().textContent).toBe('Go');
  });

  it('allows a retry after a failure', async () => {
    const onSubmit = vi
      .fn<ComposerOptions['onSubmit']>()
      .mockRejectedValueOnce(new Error('x'))
      .mockResolvedValue(undefined);
    mount({ onSubmit });
    type('hello');
    press('Enter');
    await tick();
    press('Enter');
    await tick();
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(message().hidden).toBe(true);
  });
});

describe('cancel', () => {
  it('Esc cancels and the event does not travel further', () => {
    const onCancel = vi.fn();
    mount({ onCancel });
    const seen = vi.fn();
    document.body.addEventListener('keydown', seen);
    expect(press('Escape').defaultPrevented).toBe(true);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(seen).not.toHaveBeenCalled();
  });

  it('without a cancel handler Esc is left alone and there is no cancel button', () => {
    mount();
    expect(press('Escape').defaultPrevented).toBe(false);
    expect(document.querySelectorAll('button[type=button]')).toHaveLength(0);
  });

  it('the cancel button cancels', () => {
    const onCancel = vi.fn();
    mount({ onCancel });
    (document.querySelector('button[type=button]') as HTMLButtonElement).click();
    expect(onCancel).toHaveBeenCalled();
  });
});

describe('pictures', () => {
  it('a pasted picture becomes a thumbnail with a remove button, and is sent as base64', async () => {
    const onSubmit = vi.fn(async () => {});
    mount({ onSubmit });
    expect(paste(png()).defaultPrevented).toBe(true);
    await eventually(() => expect(document.querySelectorAll('.cmp-tray li')).toHaveLength(1));
    const items = document.querySelectorAll('.cmp-tray li');
    expect(items).toHaveLength(1);
    expect(items[0]?.querySelector('img')?.getAttribute('alt')).toBe(NOTES_STRINGS.imageAlt(1));
    expect(items[0]?.querySelector('button')?.getAttribute('aria-label')).toBe(
      NOTES_STRINGS.imageRemove(1),
    );
    type('see');
    press('Enter');
    await eventually(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit).toHaveBeenCalledWith({
      text: 'see',
      attachments: [{ mime: 'image/png', dataBase64: 'AAAAAA==' }],
    });
  });

  it('the remove button drops the picture', async () => {
    mount();
    paste(png());
    await eventually(() => expect(document.querySelectorAll('.cmp-tray li')).toHaveLength(1));
    (document.querySelector('.cmp-tray button') as HTMLButtonElement).click();
    expect(document.querySelectorAll('.cmp-tray li')).toHaveLength(0);
    expect((document.querySelector('.cmp-tray') as HTMLElement).hidden).toBe(true);
  });

  it('refuses a fifth picture, a big one and a wrong type with a clear message', async () => {
    mount();
    for (let i = 0; i < LIMITS.attachmentsPerMessage; i++) paste(png(`${i}.png`));
    await eventually(() =>
      expect(document.querySelectorAll('.cmp-tray li')).toHaveLength(LIMITS.attachmentsPerMessage),
    );
    paste(png('5.png'));
    await eventually(() =>
      expect(message().textContent).toBe(NOTES_STRINGS.imageTooMany(LIMITS.attachmentsPerMessage)),
    );
    expect(document.querySelectorAll('.cmp-tray li')).toHaveLength(LIMITS.attachmentsPerMessage);
    expect(message().textContent).toBe(NOTES_STRINGS.imageTooMany(LIMITS.attachmentsPerMessage));

    paste(new File(['x'], 'v.svg', { type: 'image/svg+xml' }));
    expect(message().textContent).toBe(NOTES_STRINGS.imageType);

    const big = png('big.png', 4);
    Object.defineProperty(big, 'size', { value: LIMITS.attachmentBytes + 1 });
    document.querySelector<HTMLButtonElement>('.cmp-tray button')?.click();
    paste(big);
    expect(message().textContent).toBe(NOTES_STRINGS.imageTooLarge(8));
  });

  it('ignores pictures when attachments are not available', () => {
    mount({ allowImages: false });
    expect(paste(png()).defaultPrevented).toBe(false);
    expect(document.querySelectorAll('.cmp-tray li')).toHaveLength(0);
  });

  it('does not take over a plain text paste', () => {
    mount();
    const event = new Event('paste', { cancelable: true });
    Object.defineProperty(event, 'clipboardData', { value: { items: [] } });
    field().dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
});

describe('focus and initial text', () => {
  it('starts with the given text and can take focus', () => {
    mount({ initialText: 'old' });
    expect(field().value).toBe('old');
    composer?.focus();
    expect(document.activeElement).toBe(field());
  });
});
