export interface Hotkey {
    /** `KeyboardEvent.code`. */
    code: string;
    alt: boolean;
    ctrl: boolean;
    shift: boolean;
    meta: boolean;
}
/** "Alt+U" -> { code: 'KeyU', alt: true }. Returns null when no key is named. */
export declare function parseHotkey(text: string): Hotkey | null;
export declare function matchesHotkey(event: KeyboardEvent, hotkey: Hotkey): boolean;
/** Readable form for tooltips: "alt+u" -> "Alt+U". */
export declare function formatHotkey(text: string): string;
/** True when typing into this node produces text, so single-key shortcuts must stay out of the way. */
export declare function isTextEntry(node: EventTarget | null): boolean;
