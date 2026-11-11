import { type AttachmentUpload, LIMITS } from '../../shared';
import { h } from '../shell/dom.util';
import {
  checkImage,
  type ImageProblem,
  imagesFromClipboard,
  readAsBase64,
} from './attachments.util';
import { NOTES_STRINGS } from './notes.strings.constant';
import { describeError } from './notes-error.util';

export interface Draft {
  text: string;
  attachments: AttachmentUpload[];
}

export interface ComposerOptions {
  /** Accessible name of the field. */
  fieldLabel: string;
  placeholder: string;
  submitLabel: string;
  initialText?: string;
  /** Pictures can be pasted (the transport accepts attachments). */
  allowImages: boolean;
  /** Resolves when the draft was accepted; a rejection is shown and the input is kept. */
  onSubmit(draft: Draft): Promise<void>;
  /** Shows a cancel button and makes Esc in the field call this. */
  onCancel?(): void;
  cancelLabel?: string;
}

export interface Composer {
  readonly element: HTMLElement;
  focus(): void;
  destroy(): void;
}

interface Picture {
  mime: string;
  dataBase64: string;
  url: string;
  owned: boolean;
}

const PROBLEMS: Record<ImageProblem, () => string> = {
  type: () => NOTES_STRINGS.imageType,
  size: () => NOTES_STRINGS.imageTooLarge(LIMITS.attachmentBytes / (1024 * 1024)),
  count: () => NOTES_STRINGS.imageTooMany(LIMITS.attachmentsPerMessage),
};

function previewUrl(file: Blob, mime: string, base64: string): { url: string; owned: boolean } {
  if (typeof URL.createObjectURL === 'function') {
    return { url: URL.createObjectURL(file), owned: true };
  }
  return { url: `data:${mime};base64,${base64}`, owned: false };
}

/**
 * Text field with Enter-to-send, a tray of pasted pictures and an error line. The same piece serves
 * the first comment, the answer to a question, the clarification on return and an edit.
 */
export function createComposer(options: ComposerOptions): Composer {
  const field = h('textarea', {
    class: 'cmp-field',
    rows: '3',
    placeholder: options.placeholder,
    'aria-label': options.fieldLabel,
  });
  field.value = options.initialText ?? '';

  const tray = h('ul', { class: 'cmp-tray', 'aria-label': NOTES_STRINGS.imageTray, hidden: '' });
  const message = h('p', { class: 'cmp-msg', hidden: '' });
  const submit = h('button', { class: 'cmp-send', type: 'submit' }, [options.submitLabel]);
  const cancel = options.onCancel
    ? h('button', { class: 'cmp-cancel', type: 'button' }, [
        options.cancelLabel ?? NOTES_STRINGS.cancel,
      ])
    : null;
  const form = h('form', { class: 'cmp', novalidate: '' }, [
    field,
    tray,
    message,
    h('div', { class: 'cmp-actions' }, [cancel, submit]),
  ]);

  const pictures: Picture[] = [];
  /** Pictures being read; they count against the limit already. */
  let reading = 0;
  let busy = false;
  let destroyed = false;

  function say(text: string | null, kind: 'alert' | 'status' = 'alert'): void {
    message.hidden = text === null;
    message.textContent = text ?? '';
    message.setAttribute('role', kind);
  }

  function release(picture: Picture): void {
    if (picture.owned) URL.revokeObjectURL(picture.url);
  }

  function renderTray(): void {
    tray.hidden = pictures.length === 0;
    tray.replaceChildren(
      ...pictures.map((picture, index) => {
        const number = index + 1;
        const remove = h('button', {
          class: 'cmp-thumb-remove',
          type: 'button',
          'aria-label': NOTES_STRINGS.imageRemove(number),
        });
        remove.textContent = '×';
        remove.addEventListener('click', () => {
          pictures.splice(pictures.indexOf(picture), 1);
          release(picture);
          renderTray();
          field.focus();
        });
        return h('li', { class: 'cmp-thumb' }, [
          h('img', { src: picture.url, alt: NOTES_STRINGS.imageAlt(number) }),
          remove,
        ]);
      }),
    );
  }

  async function addPicture(file: File): Promise<void> {
    const problem = checkImage(file, pictures.length + reading);
    if (problem) {
      say(PROBLEMS[problem](), 'status');
      return;
    }
    reading++;
    try {
      const dataBase64 = await readAsBase64(file);
      if (destroyed) return;
      pictures.push({ mime: file.type, dataBase64, ...previewUrl(file, file.type, dataBase64) });
      say(null);
      renderTray();
    } catch {
      say(NOTES_STRINGS.imageFailed);
    } finally {
      reading--;
    }
  }

  function setBusy(value: boolean): void {
    busy = value;
    submit.disabled = value;
    submit.textContent = value ? NOTES_STRINGS.sending : options.submitLabel;
    form.setAttribute('aria-busy', String(value));
  }

  async function send(): Promise<void> {
    if (busy) return;
    const text = field.value.trim();
    if (text === '') {
      say(NOTES_STRINGS.textRequired);
      field.focus();
      return;
    }
    say(null);
    setBusy(true);
    try {
      await options.onSubmit({
        text,
        attachments: pictures.map(({ mime, dataBase64 }) => ({ mime, dataBase64 })),
      });
    } catch (error) {
      if (destroyed) return;
      say(describeError(error));
      setBusy(false);
      field.focus();
      return;
    }
    if (!destroyed) setBusy(false);
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void send();
  });

  field.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      void send();
    } else if (event.key === 'Escape' && options.onCancel) {
      event.preventDefault();
      event.stopPropagation();
      options.onCancel();
    }
  });

  field.addEventListener('paste', (event) => {
    if (!options.allowImages) return;
    const files = imagesFromClipboard(event.clipboardData);
    if (files.length === 0) return;
    event.preventDefault();
    for (const file of files) void addPicture(file);
  });

  cancel?.addEventListener('click', () => options.onCancel?.());

  return {
    element: form,
    focus: () => field.focus(),
    destroy() {
      destroyed = true;
      for (const picture of pictures.splice(0)) release(picture);
    },
  };
}
