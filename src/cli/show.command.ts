import { boolFlag, parseNoteId } from './cli-args.util';
import type { CliCommandDefinition } from './cli-command.types';
import { openStore } from './cli-store.util';
import { formatNote } from './note-format.util';

export const showCommand: CliCommandDefinition = {
  name: 'show',
  options: { json: { type: 'boolean' } },
  async run(parsed, context) {
    const id = parseNoteId(parsed.positionals, 'show');
    const { root, notes, attachments } = openStore(parsed, context);
    const note = await notes.get(id);
    context.stdout.write(
      boolFlag(parsed, 'json')
        ? `${JSON.stringify(note, null, 2)}\n`
        : `${formatNote(note, (file) => attachments.pathOf(file), root)}\n`,
    );
    return 0;
  },
};
