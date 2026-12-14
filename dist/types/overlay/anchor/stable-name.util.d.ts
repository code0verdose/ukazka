/** False for ids produced by frameworks (React useId, Mantine, Radix) and for hashes or long numbers. */
export declare function isStableId(id: string): boolean;
/**
 * False for classes generated at build time (CSS-module hashes, emotion, styled-components, styled-jsx,
 * Mantine utility classes) and for ones that would need escaping in a selector (Tailwind variants).
 */
export declare function isStableClass(name: string): boolean;
