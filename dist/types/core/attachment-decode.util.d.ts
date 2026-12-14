import { type AttachmentMime, type AttachmentUpload } from '../shared';
export type ImageExtension = 'png' | 'jpg' | 'webp' | 'gif';
export interface ImageKind {
    mime: AttachmentMime;
    ext: ImageExtension;
}
/** An upload after validation: real bytes and the type derived from them. */
export interface DecodedImage extends ImageKind {
    bytes: Buffer;
}
/** Detects the image type by file signature; the declared mime is never consulted. */
export declare function sniffImage(bytes: Buffer): ImageKind | null;
/**
 * Validates uploads and decodes them. Throws bad_request for malformed input,
 * too_large over the limits and unsupported_media when the content is not a supported image.
 */
export declare function decodeAttachments(uploads: readonly AttachmentUpload[] | undefined): DecodedImage[];
