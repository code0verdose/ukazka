import { type AttachmentUpload } from '../../shared';
export interface Draft {
    text: string;
    attachments: AttachmentUpload[];
}
export interface ComposerOptions {
    /** Accessible name of the field. */
    fieldLabel: string;
    placeholder: string;
    submitLabel: string;
    initialText?: string;
    /** Pictures can be pasted (the transport accepts attachments). */
    allowImages: boolean;
    /** Resolves when the draft was accepted; a rejection is shown and the input is kept. */
    onSubmit(draft: Draft): Promise<void>;
    /** Shows a cancel button and makes Esc in the field call this. */
    onCancel?(): void;
    cancelLabel?: string;
}
export interface Composer {
    readonly element: HTMLElement;
    focus(): void;
    destroy(): void;
}
/**
 * Text field with Enter-to-send, a tray of pasted pictures and an error line. The same piece serves
 * the first comment, the answer to a question, the clarification on return and an edit.
 */
export declare function createComposer(options: ComposerOptions): Composer;
