import { type AttachmentRepository } from '../core/attachment.repository';
import { type NoteRepository } from '../core/note.repository';
import { type ParsedArgs } from './cli-args.util';
import type { CliContext } from './cli-context.types';
export interface CliStore {
    root: string;
    notes: NoteRepository;
    attachments: AttachmentRepository;
}
/** Opens the storage of the project the command was started in (or `--root`). */
export declare function openStore(parsed: ParsedArgs, context: CliContext): CliStore;
