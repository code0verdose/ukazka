import {
  type AttachmentRepository,
  createAttachmentRepository,
} from '../core/attachment.repository';
import { createNoteRepository, type NoteRepository } from '../core/note.repository';
import { type ParsedArgs, resolveRoot, stringFlag } from './cli-args.util';
import type { CliContext } from './cli-context.types';

export interface CliStore {
  root: string;
  notes: NoteRepository;
  attachments: AttachmentRepository;
}

/** Opens the storage of the project the command was started in (or `--root`). */
export function openStore(parsed: ParsedArgs, context: CliContext): CliStore {
  const root = resolveRoot(stringFlag(parsed, 'root'), context.cwd);
  return {
    root,
    notes: createNoteRepository({
      root,
      onWarning: (message) => context.stderr.write(`ukazka: ${message}\n`),
    }),
    attachments: createAttachmentRepository(root),
  };
}
