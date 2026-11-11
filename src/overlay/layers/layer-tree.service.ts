const SVG_NS = 'http://www.w3.org/2000/svg';

export interface TreeRow {
  element: Element;
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
  /** Index of the parent's row, -1 for the root. */
  parentIndex: number;
  /** 1-based position among the shown siblings and their number, for `aria-posinset`/`aria-setsize`. */
  posInSet: number;
  setSize: number;
}

export interface LayerTreeOptions {
  root: Element;
  /** Whether an element belongs in the tree (service tags and overlay nodes do not). */
  accept(element: Element): boolean;
}

export interface LayerTree {
  /** Flat list of the rows that are shown. The same array until the tree changes. */
  rows(): readonly TreeRow[];
  indexOf(element: Element): number;
  isExpanded(element: Element): boolean;
  expand(element: Element): void;
  collapse(element: Element): void;
  toggle(element: Element): void;
  /**
   * Opens the ancestors of the element so it has a row. An element that has none (inside an svg, or
   * a service tag) resolves to the nearest ancestor that does. Returns that row's index, -1 when the
   * element is not under the root.
   */
  reveal(element: Element): number;
  /** Re-reads the page after DOM changes; opened nodes that are still there stay opened. */
  refresh(): void;
}

/**
 * The tree model behind the layers panel. Children of a node are read only when it opens, so a
 * page with thousands of elements costs nothing until the developer goes there.
 */
export function createLayerTree({ root, accept }: LayerTreeOptions): LayerTree {
  const expanded = new Set<Element>([root]);
  const childCache = new Map<Element, Element[]>();
  let cached: TreeRow[] | null = null;
  let positions = new Map<Element, number>();

  function childrenOf(element: Element): Element[] {
    let children = childCache.get(element);
    if (!children) {
      children = element.namespaceURI === SVG_NS ? [] : Array.from(element.children).filter(accept);
      childCache.set(element, children);
    }
    return children;
  }

  function canOpen(element: Element): boolean {
    if (element.namespaceURI === SVG_NS) return false;
    const known = childCache.get(element);
    if (known) return known.length > 0;
    for (const child of element.children) if (accept(child)) return true;
    return false;
  }

  // The first visit of the page opens the way to what is on screen: html and body.
  if (document.body && root === document.documentElement) expanded.add(document.body);

  function invalidate(): void {
    cached = null;
  }

  function build(): TreeRow[] {
    const out: TreeRow[] = [];
    positions = new Map();
    const stack = [{ element: root, depth: 0, parentIndex: -1, posInSet: 1, setSize: 1 }];
    for (let frame = stack.pop(); frame; frame = stack.pop()) {
      const { element } = frame;
      const open = expanded.has(element) && canOpen(element);
      const index = out.length;
      out.push({
        element,
        depth: frame.depth,
        hasChildren: open || canOpen(element),
        expanded: open,
        parentIndex: frame.parentIndex,
        posInSet: frame.posInSet,
        setSize: frame.setSize,
      });
      positions.set(element, index);
      if (!open) continue;
      const children = childrenOf(element);
      for (let i = children.length - 1; i >= 0; i--) {
        stack.push({
          element: children[i] as Element,
          depth: frame.depth + 1,
          parentIndex: index,
          posInSet: i + 1,
          setSize: children.length,
        });
      }
    }
    return out;
  }

  function rows(): readonly TreeRow[] {
    cached ??= build();
    return cached;
  }

  return {
    rows,
    indexOf(element) {
      rows();
      return positions.get(element) ?? -1;
    },
    isExpanded: (element) => expanded.has(element) && canOpen(element),
    expand(element) {
      if (expanded.has(element) || !canOpen(element)) return;
      expanded.add(element);
      invalidate();
    },
    collapse(element) {
      if (expanded.delete(element)) invalidate();
    },
    toggle(element) {
      if (expanded.has(element)) this.collapse(element);
      else this.expand(element);
    },
    reveal(element) {
      if (!root.contains(element)) return -1;
      const path: Element[] = [];
      for (let el: Element | null = element; el; el = el.parentElement) {
        path.unshift(el);
        if (el === root) break;
      }
      // Walk down while the nodes belong in the tree; an svg ends the walk, being a leaf.
      let reached = root;
      for (const node of path.slice(1)) {
        if (!accept(node) || reached.namespaceURI === SVG_NS) break;
        expanded.add(reached);
        reached = node;
      }
      invalidate();
      return this.indexOf(reached);
    },
    refresh() {
      childCache.clear();
      for (const element of [...expanded]) {
        if (element !== root && !root.contains(element)) expanded.delete(element);
      }
      invalidate();
    },
  };
}
