function packagePrefix(name: string): string {
  return name.slice(0, name.lastIndexOf('/') + 1);
}

function shortName(name: string): string {
  return name.slice(name.lastIndexOf('/') + 1);
}

/**
 * The component name to show for an element, from its chain (nearest first).
 * A leading run of names sharing one package prefix (`@mantine/core/Box < @mantine/core/Button`)
 * is a library component wrapping its own internals, so the outermost one is shown, without the
 * prefix. Names without a prefix are app components: the nearest one wins.
 */
export function displayComponent(chain: readonly string[]): string | null {
  const first = chain[0];
  if (!first) return null;
  const prefix = packagePrefix(first);
  if (!prefix) return first;
  let outermost = first;
  for (const name of chain) {
    if (packagePrefix(name) !== prefix) break;
    outermost = name;
  }
  return shortName(outermost);
}
