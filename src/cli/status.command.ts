import { join } from 'node:path';
import { STORAGE_DIR, sanitizeText } from '../shared';
import { expectNoPositionals } from './cli-args.util';
import type { CliCommandDefinition } from './cli-command.types';
import { openStore } from './cli-store.util';
import { formatSummary } from './note-format.util';

export const statusCommand: CliCommandDefinition = {
  name: 'status',
  async run(parsed, context) {
    expectNoPositionals(parsed, 'status');
    const { root, notes } = openStore(parsed, context);
    const all = await notes.list();
    const summary = formatSummary(all);
    context.stdout.write(
      `корень: ${sanitizeText(root)}\nхранилище: ${sanitizeText(join(root, STORAGE_DIR))}\nзамечания: всего ${all.length}${summary ? ` (${summary})` : ''}\n`,
    );
    return 0;
  },
};
