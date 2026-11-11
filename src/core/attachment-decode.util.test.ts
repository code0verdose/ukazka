import { describe, expect, it } from 'vitest';
import { LIMITS, UkazkaError } from '../shared';
import { decodeAttachments, sniffImage } from './attachment-decode.util';
import { imageBytes, upload } from './note-input.fixture';

function codeOf(fn: () => unknown): string | undefined {
  try {
    fn();
  } catch (error) {
    return error instanceof UkazkaError ? error.code : 'not-ukazka-error';
  }
  return undefined;
}

describe('sniffImage', () => {
  it.each([
    ['png', 'image/png', 'png'],
    ['jpeg', 'image/jpeg', 'jpg'],
    ['webp', 'image/webp', 'webp'],
    ['gif', 'image/gif', 'gif'],
  ] as const)('recognises %s by its signature', (kind, mime, ext) => {
    expect(sniffImage(imageBytes(kind))).toEqual({ mime, ext });
  });

  it('rejects other content, including a short buffer', () => {
    expect(sniffImage(imageBytes('text'))).toBeNull();
    expect(sniffImage(Buffer.from([0x89]))).toBeNull();
  });
});

describe('decodeAttachments', () => {
  it('returns nothing for no uploads', () => {
    expect(decodeAttachments(undefined)).toEqual([]);
  });

  it('trusts the content, not the declared mime', () => {
    const [image] = decodeAttachments([upload('jpeg', 'image/png')]);
    expect(image?.mime).toBe('image/jpeg');
    expect(image?.ext).toBe('jpg');
  });

  it('rejects a non-image with unsupported_media even if it claims to be a png', () => {
    expect(codeOf(() => decodeAttachments([upload('text', 'image/png')]))).toBe(
      'unsupported_media',
    );
  });

  it('rejects more than the allowed number of attachments with too_large', () => {
    const many = Array.from({ length: LIMITS.attachmentsPerMessage + 1 }, () => upload('png'));
    expect(codeOf(() => decodeAttachments(many))).toBe('too_large');
  });

  it('rejects an oversized attachment with too_large', () => {
    const big = upload('png', 'image/png', LIMITS.attachmentBytes + 1);
    expect(codeOf(() => decodeAttachments([big]))).toBe('too_large');
  });

  it('accepts an attachment exactly at the limit', () => {
    const edge = upload('png', 'image/png', LIMITS.attachmentBytes);
    expect(decodeAttachments([edge])).toHaveLength(1);
  });

  it('rejects malformed base64 and non-array input with bad_request', () => {
    expect(codeOf(() => decodeAttachments([{ mime: 'image/png', dataBase64: '@@@' }]))).toBe(
      'bad_request',
    );
    expect(codeOf(() => decodeAttachments([{ mime: 'image/png', dataBase64: '' }]))).toBe(
      'bad_request',
    );
    expect(codeOf(() => decodeAttachments('nope' as never))).toBe('bad_request');
  });
});
