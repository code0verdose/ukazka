export interface Hotkey {
  /** `KeyboardEvent.code`. */
  code: string;
  alt: boolean;
  ctrl: boolean;
  shift: boolean;
  meta: boolean;
}

const MODIFIERS: Record<string, 'alt' | 'ctrl' | 'shift' | 'meta'> = {
  alt: 'alt',
  option: 'alt',
  ctrl: 'ctrl',
  control: 'ctrl',
  shift: 'shift',
  meta: 'meta',
  cmd: 'meta',
  command: 'meta',
};

/** "Alt+U" -> { code: 'KeyU', alt: true }. Returns null when no key is named. */
export function parseHotkey(text: string): Hotkey | null {
  const result: Hotkey = { code: '', alt: false, ctrl: false, shift: false, meta: false };
  for (const raw of text.split('+')) {
    const part = raw.trim();
    if (!part) continue;
    const modifier = MODIFIERS[part.toLowerCase()];
    if (modifier) {
      result[modifier] = true;
    } else if (/^[a-z]$/i.test(part)) {
      result.code = `Key${part.toUpperCase()}`;
    } else if (/^\d$/.test(part)) {
      result.code = `Digit${part}`;
    } else {
      result.code = part;
    }
  }
  return result.code ? result : null;
}

export function matchesHotkey(event: KeyboardEvent, hotkey: Hotkey): boolean {
  return (
    event.code === hotkey.code &&
    event.altKey === hotkey.alt &&
    event.ctrlKey === hotkey.ctrl &&
    event.shiftKey === hotkey.shift &&
    event.metaKey === hotkey.meta
  );
}

/** Readable form for tooltips: "alt+u" -> "Alt+U". */
export function formatHotkey(text: string): string {
  const hotkey = parseHotkey(text);
  if (!hotkey) return text;
  const parts: string[] = [];
  if (hotkey.ctrl) parts.push('Ctrl');
  if (hotkey.alt) parts.push('Alt');
  if (hotkey.shift) parts.push('Shift');
  if (hotkey.meta) parts.push('Meta');
  parts.push(hotkey.code.replace(/^(Key|Digit)/, ''));
  return parts.join('+');
}

const NON_TEXT_INPUTS = new Set([
  'button',
  'checkbox',
  'radio',
  'submit',
  'reset',
  'range',
  'color',
  'file',
  'image',
]);

/** True when typing into this node produces text, so single-key shortcuts must stay out of the way. */
export function isTextEntry(node: EventTarget | null): boolean {
  if (!(node instanceof HTMLElement)) return false;
  if (node instanceof HTMLTextAreaElement || node instanceof HTMLSelectElement) return true;
  if (node instanceof HTMLInputElement) return !NON_TEXT_INPUTS.has(node.type);
  return node.isContentEditable || node.getAttribute('contenteditable') === 'true';
}
