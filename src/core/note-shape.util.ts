import {
  ATTACHMENT_FILE_PATTERN,
  type MessageAuthor,
  type MessageKind,
  type Note,
  type NoteStatus,
} from '../shared';

type Obj = Record<string, unknown>;

const STATUSES: readonly NoteStatus[] = [
  'open',
  'in_progress',
  'question',
  'review',
  'done',
  'dismissed',
];
const AUTHORS: readonly MessageAuthor[] = ['user', 'agent'];
const KINDS: readonly MessageKind[] = [
  'comment',
  'reply',
  'reopen',
  'accept',
  'dismiss',
  'question',
  'resolution',
];
const MIMES: readonly string[] = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

function isRecord(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function bad(path: string, expected: string): never {
  throw new Error(`${path} must be ${expected}`);
}

function record(value: unknown, path: string): Obj {
  if (!isRecord(value)) bad(path, 'an object');
  return value;
}

function str(value: unknown, path: string): string {
  if (typeof value !== 'string') bad(path, 'a string');
  return value;
}

function num(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) bad(path, 'a finite number');
  return value;
}

function strings(value: unknown, path: string): string[] {
  if (!Array.isArray(value)) bad(path, 'a list');
  return value.map((item, index) => str(item, `${path}[${index}]`));
}

function stringMap(value: unknown, path: string): void {
  for (const [key, item] of Object.entries(record(value, path))) str(item, `${path}.${key}`);
}

/** Optional field: absent or null is fine, anything else must pass `check`. */
function optional(o: Obj, key: string, path: string, check: (v: unknown, p: string) => unknown) {
  const value = o[key];
  if (value !== undefined && value !== null) check(value, `${path}.${key}`);
}

function source(value: unknown, path: string): void {
  const o = record(value, path);
  str(o.file, `${path}.file`);
  num(o.line, `${path}.line`);
  num(o.column, `${path}.column`);
}

function checkAnchor(value: unknown): void {
  const o = record(value, 'anchor');
  str(o.selector, 'anchor.selector');
  strings(o.path, 'anchor.path');
  str(o.tag, 'anchor.tag');
  const rect = record(o.rect, 'anchor.rect');
  for (const key of ['x', 'y', 'width', 'height']) num(rect[key], `anchor.rect.${key}`);
  optional(o, 'id', 'anchor', str);
  optional(o, 'role', 'anchor', str);
  optional(o, 'label', 'anchor', str);
  optional(o, 'text', 'anchor', str);
  optional(o, 'classes', 'anchor', strings);
  optional(o, 'components', 'anchor', strings);
  optional(o, 'attrs', 'anchor', stringMap);
  optional(o, 'styles', 'anchor', stringMap);
  optional(o, 'source', 'anchor', source);
  optional(o, 'sourceNearest', 'anchor', (v, p) => {
    source(v, p);
    num(record(v, p).distance, `${p}.distance`);
  });
  optional(o, 'sourceIndex', 'anchor', num);
}

function checkAttachment(value: unknown, path: string): void {
  const o = record(value, path);
  if (!ATTACHMENT_FILE_PATTERN.test(str(o.file, `${path}.file`))) {
    bad(`${path}.file`, 'a generated attachment name');
  }
  if (!MIMES.includes(str(o.mime, `${path}.mime`))) bad(`${path}.mime`, 'an image type');
  num(o.bytes, `${path}.bytes`);
}

function checkMessage(value: unknown, path: string): void {
  const o = record(value, path);
  if (!AUTHORS.includes(o.author as MessageAuthor)) bad(`${path}.author`, 'user or agent');
  if (!KINDS.includes(o.kind as MessageKind)) bad(`${path}.kind`, 'a known message kind');
  str(o.text, `${path}.text`);
  str(o.at, `${path}.at`);
  optional(o, 'agent', path, str);
  optional(o, 'files', path, strings);
  optional(o, 'attachments', path, (v, p) => {
    if (!Array.isArray(v)) bad(p, 'a list');
    v.forEach((item, index) => {
      checkAttachment(item, `${p}[${index}]`);
    });
  });
}

/**
 * Checks the whole structure of a parsed note file and returns it typed. Error messages
 * name the field only, never its content. Throws on the first problem.
 */
export function assertNoteShape(value: unknown, expectedId: number): Note {
  const note = record(value, 'note');
  if (note.id !== expectedId) throw new Error('id does not match the file name');
  if (!STATUSES.includes(note.status as NoteStatus)) throw new Error('unknown status');
  str(note.createdAt, 'createdAt');
  str(note.updatedAt, 'updatedAt');

  const page = record(note.page, 'page');
  str(page.url, 'page.url');
  str(page.path, 'page.path');
  optional(page, 'title', 'page', str);

  const viewport = record(note.viewport, 'viewport');
  for (const key of ['width', 'height', 'dpr']) num(viewport[key], `viewport.${key}`);

  checkAnchor(note.anchor);

  if (!Array.isArray(note.thread) || note.thread.length === 0) throw new Error('empty thread');
  note.thread.forEach((message, index) => {
    checkMessage(message, `thread[${index}]`);
  });
  return note as unknown as Note;
}
