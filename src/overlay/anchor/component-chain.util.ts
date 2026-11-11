const FIBER_KEY_PREFIXES = ['__reactFiber$', '__reactInternalInstance$'];
const FORWARD_REF = Symbol.for('react.forward_ref');
const MEMO = Symbol.for('react.memo');
const MAX_COMPONENTS = 8;
const MAX_STEPS = 500;
const MAX_WRAPPER_DEPTH = 4;

/** The slice of a React fiber this module reads. React's internals are unversioned, so all of it is optional. */
interface FiberLike {
  type?: unknown;
  return?: unknown;
}

/**
 * React component chain of an element, nearest first, read from the fiber React attaches to DOM nodes
 * (React 17-19). Empty when the page is not React or the fiber has an unexpected shape; never throws.
 */
export function componentChain(element: Element): string[] {
  const names: string[] = [];
  try {
    const seen = new Set<unknown>();
    let fiber: unknown = findFiber(element);
    for (let step = 0; isObject(fiber) && !seen.has(fiber) && step < MAX_STEPS; step++) {
      seen.add(fiber);
      const node: FiberLike = fiber;
      const name = componentName(node.type, 0);
      if (name !== null && names[names.length - 1] !== name) {
        names.push(name);
        if (names.length >= MAX_COMPONENTS) break;
      }
      fiber = node.return;
    }
  } catch {
    // Unknown fiber shape: keep whatever was collected before it.
  }
  // Theme and context wrappers at the root say nothing about where the element lives.
  while (names.length > 0 && names[names.length - 1]?.endsWith('Provider')) names.pop();
  return names;
}

function findFiber(element: Element): unknown {
  const key = Object.getOwnPropertyNames(element).find((name) =>
    FIBER_KEY_PREFIXES.some((prefix) => name.startsWith(prefix)),
  );
  return key === undefined ? null : (element as unknown as Record<string, unknown>)[key];
}

function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null;
}

function label(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null;
}

/** Name of a component type, or null for hosts, providers, fragments, lazy and anonymous ones. */
function componentName(type: unknown, depth: number): string | null {
  if (typeof type === 'function') {
    const fn = type as { displayName?: unknown; name?: unknown };
    return label(fn.displayName) ?? label(fn.name);
  }
  if (!isObject(type) || depth > MAX_WRAPPER_DEPTH) return null;
  const wrapper = type as {
    $$typeof?: unknown;
    displayName?: unknown;
    render?: unknown;
    type?: unknown;
  };
  if (wrapper.$$typeof === FORWARD_REF) {
    const render = wrapper.render as { displayName?: unknown; name?: unknown } | undefined;
    return label(wrapper.displayName) ?? label(render?.displayName) ?? label(render?.name);
  }
  if (wrapper.$$typeof === MEMO) {
    return label(wrapper.displayName) ?? componentName(wrapper.type, depth + 1);
  }
  return null;
}
