/**
 * React component chain of an element, nearest first, read from the fiber React attaches to DOM nodes
 * (React 17-19). Empty when the page is not React or the fiber has an unexpected shape; never throws.
 */
export declare function componentChain(element: Element): string[];
