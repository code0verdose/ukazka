import { join } from 'node:path';
import { type Note, type NoteStatus, STORAGE_DIR, sanitizeText } from '../shared';
import { CliUsageError } from './cli.errors';
import { boolFlag, expectNoPositionals, stringFlag } from './cli-args.util';
import type { CliCommandDefinition } from './cli-command.types';
import { openStore } from './cli-store.util';
import { formatNoteSafely, formatSummary, STATUS_ORDER } from './note-format.util';

function parseStatuses(raw: string): NoteStatus[] {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const status = STATUS_ORDER.find((candidate) => candidate === item);
      if (!status) throw new CliUsageError(`list: unknown status "${item}"`);
      return status;
    });
}

function summaryObject(notes: readonly Note[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const note of notes) counts[note.status] = (counts[note.status] ?? 0) + 1;
  return counts;
}

export const listCommand: CliCommandDefinition = {
  name: 'list',
  options: {
    status: { type: 'string' },
    all: { type: 'boolean' },
    page: { type: 'string' },
    json: { type: 'boolean' },
  },
  async run(parsed, context) {
    expectNoPositionals(parsed, 'list');
    const statusFlag = stringFlag(parsed, 'status');
    const statuses: NoteStatus[] = statusFlag ? parseStatuses(statusFlag) : ['open'];
    const pageFilter = stringFlag(parsed, 'page');
    const showAll = boolFlag(parsed, 'all');
    const { root, notes, attachments } = openStore(parsed, context);

    const scoped = (await notes.list()).filter(
      (note) =>
        !pageFilter || note.page.path.includes(pageFilter) || note.page.url.includes(pageFilter),
    );
    const shown = showAll ? scoped : scoped.filter((note) => statuses.includes(note.status));

    if (boolFlag(parsed, 'json')) {
      const data = { notes: shown, summary: summaryObject(scoped) };
      context.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
      return 0;
    }

    const summary = formatSummary(scoped);
    if (shown.length === 0) {
      const where = sanitizeText(join(root, STORAGE_DIR));
      const scope = showAll ? '' : ` (статус: ${statuses.join(', ')})`;
      context.stdout.write(
        scoped.length === 0
          ? `Замечаний пока нет. Папка: ${where}\n`
          : `Очередь пуста${scope}. Папка: ${where}\nСводка: ${summary}\n`,
      );
      return 0;
    }
    const blocks = shown.map((note) =>
      formatNoteSafely(note, (file) => attachments.pathOf(file), root),
    );
    context.stdout.write(`${blocks.join('\n\n')}\n\nСводка: ${summary}\n`);
    return 0;
  },
};
