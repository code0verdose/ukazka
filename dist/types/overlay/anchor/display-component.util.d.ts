/**
 * The component name to show for an element, from its chain (nearest first).
 * A leading run of names sharing one package prefix (`@mantine/core/Box < @mantine/core/Button`)
 * is a library component wrapping its own internals, so the outermost one is shown, without the
 * prefix. Names without a prefix are app components: the nearest one wins.
 */
export declare function displayComponent(chain: readonly string[]): string | null;
