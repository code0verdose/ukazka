import {
  ACTIVE_STATUSES,
  HISTORY_STATUSES,
  type Message,
  type Note,
  type NoteStatus,
} from '../shared';

/** Width of a label column: the longest label, "ближайший код:", plus one space. */
const LABEL_WIDTH = 15;
const INDENT = '  ';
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

function field(label: string, value: string): string {
  const [first = '', ...rest] = value.split('\n');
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
    anchor.id ? ` id="${anchor.id}"` : '',
    anchor.classes?.length ? ` class="${anchor.classes.join(' ')}"` : '',
  ].join('');
  const size = `${Math.round(anchor.rect.width)}×${Math.round(anchor.rect.height)}`;
  const text = anchor.text?.replace(/\s+/g, ' ').trim();
  return `<${anchor.tag}${attrs}> ${size}${text ? `, текст «${text}»` : ''}`;
}

function describeMessage(message: Message): string {
  const author = message.author === 'agent' ? (message.agent ?? 'agent') : 'user';
  const kind = message.kind === 'comment' ? '' : ` ${message.kind}`;
  const text = message.text || EMPTY_MESSAGE_TEXT[message.kind] || '';
  const [first = '', ...rest] = text.split('\n');
  const head = `${INDENT}${INDENT}[${author}${kind} ${time(message.at)}] ${first}`;
  const body = rest.map((line) => `${INDENT}${INDENT}${INDENT}${line}`);
  const files = message.files?.length
    ? [`${INDENT}${INDENT}${INDENT}файлы: ${message.files.join(', ')}`]
    : [];
  return [head, ...body, ...files].join('\n');
}

/**
 * Text form of a note for the agent. Empty fields are left out.
 * `attachmentPath` turns a stored file name into the absolute path to print.
 */
export function formatNote(note: Note, attachmentPath: (file: string) => string): string {
  const { anchor } = note;
  const rows: string[] = [`#${note.id} [${note.status}] ${note.page.path}`];

  rows.push(field('замечание', note.thread[0]?.text ?? ''));
  if (anchor.source) rows.push(field('код', location(anchor.source)));
  else if (anchor.sourceNearest) {
    rows.push(
      field(
        'ближайший код',
        `${location(anchor.sourceNearest)} (${pluralSteps(anchor.sourceNearest.distance)} вверх)`,
      ),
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
    rows.push(
      field('вложения', files.map((attachment) => attachmentPath(attachment.file)).join('\n')),
    );
  }
  rows.push(`${INDENT}переписка:`);
  for (const message of note.thread) rows.push(describeMessage(message));
  return rows.join('\n');
}
