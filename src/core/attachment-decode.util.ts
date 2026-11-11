import { type AttachmentMime, type AttachmentUpload, LIMITS, UkazkaError } from '../shared';

export type ImageExtension = 'png' | 'jpg' | 'webp' | 'gif';

export interface ImageKind {
  mime: AttachmentMime;
  ext: ImageExtension;
}

/** An upload after validation: real bytes and the type derived from them. */
export interface DecodedImage extends ImageKind {
  bytes: Buffer;
}

const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;
/** Longest base64 string that can still decode to the size limit. */
const MAX_BASE64_CHARS = Math.ceil(LIMITS.attachmentBytes / 3) * 4;

function startsWith(bytes: Buffer, signature: readonly number[], offset = 0): boolean {
  return signature.every((value, index) => bytes[offset + index] === value);
}

/** Detects the image type by file signature; the declared mime is never consulted. */
export function sniffImage(bytes: Buffer): ImageKind | null {
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { mime: 'image/png', ext: 'png' };
  }
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return { mime: 'image/jpeg', ext: 'jpg' };
  if (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }
  if (
    startsWith(bytes, [0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) ||
    startsWith(bytes, [0x47, 0x49, 0x46, 0x38, 0x39, 0x61])
  ) {
    return { mime: 'image/gif', ext: 'gif' };
  }
  return null;
}

/**
 * Validates uploads and decodes them. Throws bad_request for malformed input,
 * too_large over the limits and unsupported_media when the content is not a supported image.
 */
export function decodeAttachments(
  uploads: readonly AttachmentUpload[] | undefined,
): DecodedImage[] {
  if (uploads === undefined) return [];
  if (!Array.isArray(uploads)) throw new UkazkaError('bad_request', 'attachments must be an array');
  if (uploads.length > LIMITS.attachmentsPerMessage) {
    throw new UkazkaError(
      'too_large',
      `At most ${LIMITS.attachmentsPerMessage} attachments per message`,
    );
  }
  return uploads.map((item) => {
    const data = item.dataBase64;
    if (typeof data !== 'string' || !BASE64_PATTERN.test(data) || data.length % 4 !== 0) {
      throw new UkazkaError('bad_request', 'Attachment is not valid base64');
    }
    if (data.length > MAX_BASE64_CHARS) {
      throw new UkazkaError('too_large', 'Attachment is larger than the limit');
    }
    const bytes = Buffer.from(data, 'base64');
    if (bytes.length > LIMITS.attachmentBytes) {
      throw new UkazkaError('too_large', 'Attachment is larger than the limit');
    }
    const kind = sniffImage(bytes);
    if (!kind)
      throw new UkazkaError(
        'unsupported_media',
        'Attachment is not a PNG, JPEG, WebP or GIF image',
      );
    return { ...kind, bytes };
  });
}
