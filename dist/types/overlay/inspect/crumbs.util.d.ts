export interface Chain {
    /** From body down to the deepest element worth keeping. */
    chain: Element[];
    /** Position of the current element in the chain. */
    index: number;
}
/** Elements from body down to `target`; just the target when it is outside body. */
export declare function ancestorsOf(target: Element): Element[];
/**
 * Keeps the previous chain (and with it the deeper crumbs the developer walked up from) while the
 * new target is part of it; otherwise builds a fresh one.
 */
export declare function nextChain(previous: readonly Element[], target: Element): Chain;
export type CrumbSlot = number | 'gap';
/**
 * Which crumbs to show: the first one, then a gap in place of the middle, then a window that
 * contains the current crumb and a little of what lies deeper.
 */
export declare function collapseChain(length: number, current: number, maxVisible: number): CrumbSlot[];
