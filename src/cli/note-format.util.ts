import {
  ACTIVE_STATUSES,
  HISTORY_STATUSES,
  isSafeSourcePath,
  type Message,
  type Note,
  type NoteStatus,
  sanitizeText,
} from '../shared';
import { isInsideRoot } from './inside-root.util';

/** Width of a label column: the longest label, "ближайший код:", plus one space. */
const LABEL_WIDTH = 15;
const INDENT = '  ';
/** Starts every line of a message after its header, so message text cannot pose as a header. */
const MESSAGE_CONTINUATION = '│ ';

/** A single-line value from a note: no control characters, no line breaks. */
const line = (value: unknown): string => sanitizeText(String(value));
/** A multi-line value from a note: line feeds stay, nothing else unsafe does. */
const lines = (value: unknown): string => sanitizeText(String(value), { multiline: true });
const CONTINUATION = ' '.repeat(INDENT.length + LABEL_WIDTH);

/** All statuses in lifecycle order. */
export const STATUS_ORDER: readonly NoteStatus[] = [...ACTIVE_STATUSES, ...HISTORY_STATUSES];

const EMPTY_MESSAGE_TEXT: Partial<Record<Message['kind'], string>> = {
  accept: '(принято)',
  dismiss: '(отклонено)',
};

/** "1 шаг", "2 шага", "5 шагов". */
export function pluralSteps(count: number): string {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return `${count} шагов`;
  if (last === 1) return `${count} шаг`;
  if (last >= 2 && last <= 4) return `${count} шага`;
  return `${count} шагов`;
}

/** "open 2, review 1": statuses that occur, in lifecycle order. Empty for no notes. */
export function formatSummary(notes: readonly Note[]): string {
  return STATUS_ORDER.map((status) => ({
    status,
    count: notes.filter((note) => note.status === status).length,
  }))
    .filter(({ count }) => count > 0)
    .map(({ status, count }) => `${status} ${count}`)
    .join(', ');
}

/** `multiline` marks the one kind of value that may span lines; all others are cleaned to one line. */
function field(label: string, value: string, multiline = false): string {
  const [first = '', ...rest] = (multiline ? lines(value) : line(value)).split('\n');
  return [
    `${INDENT}${`${label}:`.padEnd(LABEL_WIDTH)}${first}`,
    ...rest.map((line) => `${CONTINUATION}${line}`),
  ].join('\n');
}

function location(loc: { file: string; line: number; column: number }): string {
  return `${loc.file}:${loc.line}:${loc.column}`;
}

function time(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '--:--';
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function describeElement(note: Note): string {
  const { anchor } = note;
  const attrs = [
    anchor.id ? ` id="${line(anchor.id)}"` : '',
    anchor.classes?.length ? ` class="${anchor.classes.map(line).join(' ')}"` : '',
  ].join('');
  const size = `${Math.round(anchor.rect.width)}×${Math.round(anchor.rect.height)}`;
  const text = anchor.text ? line(anchor.text.replace(/\s+/g, ' ').trim()) : '';
  return `<${line(anchor.tag)}${attrs}> ${size}${text ? `, текст «${text}»` : ''}`;
}

function describeMessage(message: Message): string {
  const author = line(message.author === 'agent' ? (message.agent ?? 'agent') : 'user');
  const kind = message.kind === 'comment' ? '' : ` ${line(message.kind)}`;
  const text = message.text || EMPTY_MESSAGE_TEXT[message.kind] || '';
  const [first = '', ...rest] = lines(text).split('\n');
  const head = `${INDENT}${INDENT}[${author}${kind} ${time(message.at)}] ${first}`;
  const prefix = `${INDENT}${INDENT}${INDENT}${MESSAGE_CONTINUATION}`;
  const body = rest.map((row) => `${prefix}${row}`);
  const files = message.files?.length
    ? [`${prefix}файлы: ${message.files.map(line).join(', ')}`]
    : [];
  return [head, ...body, ...files].join('\n');
}

/**
 * Text form of a note for the agent. Empty fields are left out.
 * `attachmentPath` turns a stored file name into the absolute path to print.
 * With `root`, a place in code is printed only if it also resolves to a spot inside the project.
 */
export function formatNote(
  note: Note,
  attachmentPath: (file: string) => string,
  root?: string,
): string {
  const { anchor } = note;
  const rows: string[] = [`#${note.id} [${line(note.status)}] ${line(note.page.path)}`];

  rows.push(field('замечание', note.thread[0]?.text ?? '', true));
  // Only places inside the project are printed; the agent opens whatever is printed here.
  const printable = (file: string) =>
    isSafeSourcePath(file) && (root === undefined || isInsideRoot(root, file));
  const own = anchor.source && printable(anchor.source.file) ? anchor.source : undefined;
  const nearest =
    anchor.sourceNearest && printable(anchor.sourceNearest.file) ? anchor.sourceNearest : undefined;
  if (own) rows.push(field('код', location(own)));
  else if (nearest) {
    rows.push(
      field('ближайший код', `${location(nearest)} (${pluralSteps(nearest.distance)} вверх)`),
    );
  }
  if (anchor.components?.length) rows.push(field('компоненты', anchor.components.join(' < ')));
  if (anchor.selector) rows.push(field('селектор', anchor.selector));
  rows.push(field('элемент', describeElement(note)));
  const styles = Object.entries(anchor.styles ?? {});
  if (styles.length > 0) rows.push(field('стили', styles.map(([k, v]) => `${k}:${v}`).join('; ')));
  rows.push(
    field('экран', `${note.viewport.width}×${note.viewport.height} @${note.viewport.dpr}x`),
  );
  const files = note.thread.flatMap((message) => message.attachments ?? []);
  if (files.length > 0) {
    // One path per line, each cleaned on its own: the line feed between them is ours, not the note's.
    const paths = files.map((attachment) => line(attachmentPath(attachment.file)));
    rows.push(field('вложения', paths.join('\n'), true));
  }
  rows.push(`${INDENT}переписка:`);
  for (const message of note.thread) rows.push(describeMessage(message));
  return rows.join('\n');
}

/** Like `formatNote`, but a note that cannot be formatted becomes one line: it must not hide the rest. */
export function formatNoteSafely(
  note: Note,
  attachmentPath: (file: string) => string,
  root?: string,
): string {
  try {
    return formatNote(note, attachmentPath, root);
  } catch {
    return `#${Number(note.id)} [${line(note.status)}] (запись повреждена, показать не удалось)`;
  }
}
