import type { Message } from '../../shared';
import type { NotesTransport } from '../transport';
/** One entry of the conversation. Every piece of text goes in through `textContent`. */
export declare function createMessageView(message: Message, transport: NotesTransport): HTMLElement;
