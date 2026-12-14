export interface RowContent {
    tag: string;
    /** `#id` or `.class`, null when the element has neither. */
    name: string | null;
    /** Component the element roots, null for any other element. */
    component: string | null;
    /** Start of the text of a leaf. */
    text: string | null;
}
/** What a tree row says about an element. */
export declare function describeRow(element: Element, isLeaf: boolean): RowContent;
