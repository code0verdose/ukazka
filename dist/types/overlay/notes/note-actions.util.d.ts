import { type NoteStatus, type UserAction } from '../../shared';
export type UserActionType = UserAction['type'];
export declare function availableActions(status: NoteStatus): UserActionType[];
