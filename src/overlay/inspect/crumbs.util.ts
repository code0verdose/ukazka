export interface Chain {
  /** From body down to the deepest element worth keeping. */
  chain: Element[];
  /** Position of the current element in the chain. */
  index: number;
}

/** Elements from body down to `target`; just the target when it is outside body. */
export function ancestorsOf(target: Element): Element[] {
  const result: Element[] = [];
  for (let el: Element | null = target; el; el = el.parentElement) {
    result.unshift(el);
    if (el === document.body) return result;
  }
  return [target];
}

function isIntact(chain: readonly Element[]): boolean {
  return chain.every((el, i) => {
    const above = chain[i - 1];
    return el.isConnected && (!above || el.parentElement === above);
  });
}

/**
 * Keeps the previous chain (and with it the deeper crumbs the developer walked up from) while the
 * new target is part of it; otherwise builds a fresh one.
 */
export function nextChain(previous: readonly Element[], target: Element): Chain {
  const at = previous.indexOf(target);
  if (at !== -1 && isIntact(previous)) return { chain: previous as Element[], index: at };
  const chain = ancestorsOf(target);
  return { chain, index: chain.length - 1 };
}

export type CrumbSlot = number | 'gap';

/**
 * Which crumbs to show: the first one, then a gap in place of the middle, then a window that
 * contains the current crumb and a little of what lies deeper.
 */
export function collapseChain(length: number, current: number, maxVisible: number): CrumbSlot[] {
  const all = Array.from({ length }, (_, i) => i);
  if (length <= maxVisible) return all;
  const windowSize = maxVisible - 2;
  const end = Math.min(length, current + 2);
  const start = Math.max(1, end - windowSize);
  const slots: CrumbSlot[] = [0];
  if (start > 1) slots.push('gap');
  for (let i = start; i < end; i++) slots.push(i);
  if (end < length) slots.push('gap');
  return slots;
}
