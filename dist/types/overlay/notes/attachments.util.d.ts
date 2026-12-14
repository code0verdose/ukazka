export declare const IMAGE_MIMES: readonly string[];
export type ImageProblem = 'type' | 'size' | 'count';
/** Why the picture cannot be attached, or null when it can. `count` is how many are attached already. */
export declare function checkImage(file: {
    type: string;
    size: number;
}, count: number): ImageProblem | null;
/** Pictures in a paste, if any. Text pastes yield an empty list and are left to the field. */
export declare function imagesFromClipboard(data: DataTransfer | null): File[];
/** Base64 of the file content, without the `data:` prefix. */
export declare function readAsBase64(file: Blob): Promise<string>;
