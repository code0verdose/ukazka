import type { OverlayState, Store } from './overlay-context.types';
export declare function createStore<T extends object>(initial: T): Store<T>;
export declare function createOverlayStore(): Store<OverlayState>;
