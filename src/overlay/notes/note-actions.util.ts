import { type NoteStatus, nextStatus, type UserAction } from '../../shared';

export type UserActionType = UserAction['type'];

/**
 * Actions the window offers per status, in display order. The lifecycle table decides what is
 * actually allowed; this list only decides what is worth showing.
 */
const OFFERED: Readonly<Record<NoteStatus, readonly UserActionType[]>> = {
  open: ['edit', 'dismiss'],
  in_progress: ['dismiss'],
  question: ['reply', 'dismiss'],
  review: ['accept', 'reopen'],
  done: ['reopen'],
  dismissed: ['reopen'],
};

export function availableActions(status: NoteStatus): UserActionType[] {
  return OFFERED[status].filter((type) => nextStatus(status, type) !== null);
}
