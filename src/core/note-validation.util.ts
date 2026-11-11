import {
  type Anchor,
  type AttachmentUpload,
  type CreateNoteInput,
  hasControlChars,
  isSafeSourcePath,
  LIMITS,
  NoteValidationError,
  type PageRef,
  type Rect,
  type SourceLoc,
  UkazkaError,
  type UserAction,
  type Viewport,
} from '../shared';

type Obj = Record<string, unknown>;

const MAX_URL = 2048;
const MAX_LABEL = 500;
const MAX_TOKEN = 200;
const MAX_LIST = 64;
const MAX_ATTRS = 16;
const MAX_STYLES = 64;
const MAX_NUMBER = 1e7;

function fail(message: string): never {
  throw new NoteValidationError(message);
}

function asObject(value: unknown, path: string): Obj {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    fail(`${path} must be an object`);
  }
  return value as Obj;
}

function isAbsent(value: unknown): boolean {
  return value === undefined || value === null;
}

function asString(value: unknown, path: string, max: number): string {
  if (typeof value !== 'string') fail(`${path} must be a string`);
  if (value.length > max) fail(`${path} is longer than ${max} characters`);
  return value;
}

/** A value that is printed on one line: control characters, line breaks and bidi marks are refused. */
function asLine(value: unknown, path: string, max: number): string {
  const text = asString(value, path, max);
  if (hasControlChars(text)) fail(`${path} must not contain control characters or line breaks`);
  return text;
}

function optLine(o: Obj, key: string, path: string, max: number): string | undefined {
  const value = o[key];
  return isAbsent(value) ? undefined : asLine(value, `${path}.${key}`, max);
}

function optString(o: Obj, key: string, path: string, max: number): string | undefined {
  const value = o[key];
  return isAbsent(value) ? undefined : asString(value, `${path}.${key}`, max);
}

function asNumber(value: unknown, path: string, min: number, max: number, int = false): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) fail(`${path} must be a finite number`);
  if (value < min || value > max) fail(`${path} is out of range`);
  if (int && !Number.isInteger(value)) fail(`${path} must be an integer`);
  return value;
}

function asStringList(
  value: unknown,
  path: string,
  maxItems: number,
  maxItem: number,
  single = false,
): string[] {
  if (!Array.isArray(value)) fail(`${path} must be an array`);
  if (value.length > maxItems) fail(`${path} has more than ${maxItems} items`);
  const read = single ? asLine : asString;
  return value.map((item, index) => read(item, `${path}[${index}]`, maxItem));
}

function asStringRecord(
  value: unknown,
  path: string,
  maxKeys: number,
  maxKey: number,
  maxValue: number,
): Record<string, string> {
  const o = asObject(value, path);
  const entries = Object.entries(o);
  if (entries.length > maxKeys) fail(`${path} has more than ${maxKeys} entries`);
  return Object.fromEntries(
    entries.map(([key, item]) => [
      asString(key, `${path} key`, maxKey),
      asString(item, `${path}.${key}`, maxValue),
    ]),
  );
}

function parseSource(value: unknown, path: string): SourceLoc {
  const o = asObject(value, path);
  return {
    file: asString(o.file, `${path}.file`, MAX_URL),
    line: asNumber(o.line, `${path}.line`, 0, MAX_NUMBER, true),
    column: asNumber(o.column, `${path}.column`, 0, MAX_NUMBER, true),
  };
}

function parseRect(value: unknown, path: string): Rect {
  const o = asObject(value, path);
  const coordinate = (key: string) => asNumber(o[key], `${path}.${key}`, -MAX_NUMBER, MAX_NUMBER);
  return {
    x: coordinate('x'),
    y: coordinate('y'),
    width: coordinate('width'),
    height: coordinate('height'),
  };
}

function parsePage(value: unknown): PageRef {
  const o = asObject(value, 'page');
  const page: PageRef = {
    url: asLine(o.url, 'page.url', MAX_URL),
    path: asLine(o.path, 'page.path', MAX_URL),
  };
  const title = optLine(o, 'title', 'page', MAX_LABEL);
  if (title !== undefined) page.title = title;
  return page;
}

function parseViewport(value: unknown): Viewport {
  const o = asObject(value, 'viewport');
  return {
    width: asNumber(o.width, 'viewport.width', 0, 100_000),
    height: asNumber(o.height, 'viewport.height', 0, 100_000),
    dpr: asNumber(o.dpr, 'viewport.dpr', 0, 16),
  };
}

function parseAnchor(value: unknown): Anchor {
  const o = asObject(value, 'anchor');
  const anchor: Anchor = {
    selector: asLine(o.selector, 'anchor.selector', MAX_URL),
    path: asStringList(o.path, 'anchor.path', MAX_LIST, MAX_TOKEN, true),
    tag: asLine(o.tag, 'anchor.tag', MAX_TOKEN),
    rect: parseRect(o.rect, 'anchor.rect'),
  };
  const id = optLine(o, 'id', 'anchor', MAX_TOKEN);
  if (id !== undefined) anchor.id = id;
  const role = optString(o, 'role', 'anchor', MAX_TOKEN);
  if (role !== undefined) anchor.role = role;
  const label = optString(o, 'label', 'anchor', MAX_LABEL);
  if (label !== undefined) anchor.label = label;
  if (!isAbsent(o.text)) {
    // Text is trimmed to the limit, not rejected: the overlay may send a longer excerpt.
    anchor.text = asString(o.text, 'anchor.text', 100_000).slice(0, LIMITS.anchorTextChars);
  }
  if (!isAbsent(o.classes))
    anchor.classes = asStringList(o.classes, 'anchor.classes', MAX_LIST, MAX_TOKEN, true);
  if (!isAbsent(o.components)) {
    anchor.components = asStringList(o.components, 'anchor.components', MAX_LIST, MAX_TOKEN, true);
  }
  if (!isAbsent(o.attrs)) {
    anchor.attrs = asStringRecord(o.attrs, 'anchor.attrs', MAX_ATTRS, MAX_TOKEN, MAX_URL);
  }
  if (!isAbsent(o.styles)) {
    anchor.styles = asStringRecord(o.styles, 'anchor.styles', MAX_STYLES, MAX_TOKEN, MAX_LABEL);
  }
  // A location that points outside the project is dropped; the note is still created.
  if (!isAbsent(o.source)) {
    const source = parseSource(o.source, 'anchor.source');
    if (isSafeSourcePath(source.file)) anchor.source = source;
  }
  if (!isAbsent(o.sourceNearest)) {
    const near = asObject(o.sourceNearest, 'anchor.sourceNearest');
    const nearest = {
      ...parseSource(near, 'anchor.sourceNearest'),
      distance: asNumber(near.distance, 'anchor.sourceNearest.distance', 0, MAX_NUMBER, true),
    };
    if (isSafeSourcePath(nearest.file)) anchor.sourceNearest = nearest;
  }
  if (!isAbsent(o.sourceIndex)) {
    anchor.sourceIndex = asNumber(o.sourceIndex, 'anchor.sourceIndex', 0, MAX_NUMBER, true);
  }
  return anchor;
}

/** Attachments are only shaped here; size and type checks happen when they are decoded. */
function parseUploads(value: unknown, path: string): AttachmentUpload[] | undefined {
  if (isAbsent(value)) return undefined;
  if (!Array.isArray(value)) fail(`${path} must be an array`);
  if (value.length > LIMITS.attachmentsPerMessage) {
    throw new UkazkaError(
      'too_large',
      `At most ${LIMITS.attachmentsPerMessage} attachments per message`,
    );
  }
  return value.map((item, index) => {
    const o = asObject(item, `${path}[${index}]`);
    return {
      mime: asString(o.mime, `${path}[${index}].mime`, MAX_TOKEN),
      dataBase64: asString(o.dataBase64, `${path}[${index}].dataBase64`, Number.MAX_SAFE_INTEGER),
    };
  });
}

/** Validates the body of POST /api/notes by hand and drops unknown fields. */
export function parseCreateNoteInput(raw: unknown): CreateNoteInput {
  const o = asObject(raw, 'body');
  const input: CreateNoteInput = {
    text: asString(o.text, 'text', Number.MAX_SAFE_INTEGER),
    page: parsePage(o.page),
    viewport: parseViewport(o.viewport),
    anchor: parseAnchor(o.anchor),
  };
  const attachments = parseUploads(o.attachments, 'attachments');
  if (attachments) input.attachments = attachments;
  return input;
}

const USER_ACTION_TYPES = ['accept', 'reopen', 'reply', 'edit', 'dismiss'];
const AGENT_ACTION_TYPES = ['start', 'resolve', 'ask'];

/** Validates the body of POST /api/notes/:id/actions. Agent actions are refused: CLI only. */
export function parseUserAction(raw: unknown): UserAction {
  const o = asObject(raw, 'body');
  const type = o.type;
  if (typeof type === 'string' && AGENT_ACTION_TYPES.includes(type)) {
    throw new UkazkaError('forbidden', `Action "${type}" is available to the agent only`);
  }
  if (typeof type !== 'string' || !USER_ACTION_TYPES.includes(type)) fail('Unknown action type');
  const text = () => asString(o.text, 'text', Number.MAX_SAFE_INTEGER);
  switch (type) {
    case 'reopen':
    case 'reply': {
      const attachments = parseUploads(o.attachments, 'attachments');
      return attachments ? { type, text: text(), attachments } : { type, text: text() };
    }
    case 'edit':
      return { type, text: text() };
    case 'accept':
      return { type };
    default:
      return { type: 'dismiss' };
  }
}
