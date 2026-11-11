import { InvalidTransitionError, NoteValidationError } from './note.errors';
import type {
  Attachment,
  CreateNoteInput,
  Message,
  Note,
  NoteAction,
  NoteActionType,
  NoteStatus,
} from './note.types';
import { LIMITS } from './protocol.constant';

interface TransitionRule {
  readonly from: readonly NoteStatus[];
  readonly to: NoteStatus | ((from: NoteStatus) => NoteStatus);
}

/** The single source of truth for the note lifecycle (docs/architecture/overview.md, section 3). */
export const TRANSITIONS: Readonly<Record<NoteActionType, TransitionRule>> = {
  start: { from: ['open', 'question'], to: 'in_progress' },
  resolve: { from: ['open', 'in_progress', 'question'], to: 'review' },
  ask: { from: ['open', 'in_progress'], to: 'question' },
  reply: {
    from: ['open', 'in_progress', 'question'],
    to: (from) => (from === 'question' ? 'open' : from),
  },
  edit: { from: ['open'], to: 'open' },
  accept: { from: ['review'], to: 'done' },
  reopen: { from: ['review', 'done', 'dismissed'], to: 'open' },
  dismiss: { from: ['open', 'in_progress', 'question', 'review'], to: 'dismissed' },
};

/** Status after the action, or null when the action is not allowed from this status. */
export function nextStatus(from: NoteStatus, action: NoteActionType): NoteStatus | null {
  const rule = TRANSITIONS[action];
  if (!rule.from.includes(from)) return null;
  return typeof rule.to === 'function' ? rule.to(from) : rule.to;
}

export interface ActionContext {
  /** ISO 8601 timestamp of the action. */
  at: string;
  /** Agent name for agent actions. */
  agent?: string;
  /** Attachments already saved to disk for this message. */
  attachments?: Attachment[];
}

function requireText(text: string): string {
  const trimmed = text.trim();
  if (trimmed.length === 0) throw new NoteValidationError('Text is required');
  if (trimmed.length > LIMITS.textChars) {
    throw new NoteValidationError(`Text is longer than ${LIMITS.textChars} characters`);
  }
  return trimmed;
}

function userMessage(kind: Message['kind'], text: string, context: ActionContext): Message {
  const message: Message = { author: 'user', kind, text, at: context.at };
  if (context.attachments?.length) message.attachments = context.attachments;
  return message;
}

function agentMessage(kind: Message['kind'], text: string, context: ActionContext): Message {
  return { author: 'agent', agent: context.agent ?? 'agent', kind, text, at: context.at };
}

/** Builds a new note in the "open" status from the overlay's input. */
export function createNote(id: number, input: CreateNoteInput, context: ActionContext): Note {
  return {
    id,
    status: 'open',
    page: input.page,
    viewport: input.viewport,
    anchor: input.anchor,
    thread: [userMessage('comment', requireText(input.text), context)],
    createdAt: context.at,
    updatedAt: context.at,
  };
}

/**
 * Applies an action and returns a new note; the input is not mutated.
 * Throws InvalidTransitionError when the status does not allow the action
 * and NoteValidationError when the action's payload is invalid.
 */
export function applyAction(note: Note, action: NoteAction, context: ActionContext): Note {
  const status = nextStatus(note.status, action.type);
  if (status === null) throw new InvalidTransitionError(note.id, note.status, action.type);

  const thread = [...note.thread];
  switch (action.type) {
    case 'start':
      break;
    case 'resolve': {
      const message = agentMessage('resolution', requireText(action.text), context);
      if (action.files?.length) message.files = action.files;
      thread.push(message);
      break;
    }
    case 'ask':
      thread.push(agentMessage('question', requireText(action.text), context));
      break;
    case 'reply':
      thread.push(userMessage('reply', requireText(action.text), context));
      break;
    case 'reopen':
      thread.push(userMessage('reopen', requireText(action.text), context));
      break;
    case 'edit': {
      const first = thread[0];
      if (first?.kind !== 'comment') throw new NoteValidationError('Note has no comment to edit');
      thread[0] = { ...first, text: requireText(action.text) };
      break;
    }
    case 'accept':
      thread.push(userMessage('accept', '', context));
      break;
    case 'dismiss':
      thread.push(userMessage('dismiss', '', context));
      break;
  }

  return { ...note, status, thread, updatedAt: context.at };
}
