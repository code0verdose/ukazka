import type { ContextBundle } from './overlay-context.service';
/**
 * One keydown listener for the whole overlay: the toggle hotkey, Esc handlers and the key
 * bindings modules registered. Keys are matched by `event.code`, so the layout does not matter.
 */
export declare function attachKeyboard({ ctx, runEscape }: ContextBundle): void;
