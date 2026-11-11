// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { LIMITS } from '../../shared';
import { checkImage, imagesFromClipboard, readAsBase64 } from './attachments.util';

describe('checkImage', () => {
  it('accepts the four image types', () => {
    for (const type of ['image/png', 'image/jpeg', 'image/webp', 'image/gif']) {
      expect(checkImage({ type, size: 10 }, 0)).toBeNull();
    }
  });

  it('refuses other types, big files and a fifth picture', () => {
    expect(checkImage({ type: 'image/svg+xml', size: 10 }, 0)).toBe('type');
    expect(checkImage({ type: 'image/png', size: LIMITS.attachmentBytes + 1 }, 0)).toBe('size');
    expect(checkImage({ type: 'image/png', size: LIMITS.attachmentBytes }, 0)).toBeNull();
    expect(checkImage({ type: 'image/png', size: 10 }, LIMITS.attachmentsPerMessage)).toBe('count');
    expect(
      checkImage({ type: 'image/png', size: 10 }, LIMITS.attachmentsPerMessage - 1),
    ).toBeNull();
  });
});

describe('imagesFromClipboard', () => {
  const file = new File(['x'], 'a.png', { type: 'image/png' });
  const item = (kind: string, type: string, f: File | null) => ({
    kind,
    type,
    getAsFile: () => f,
  });

  it('collects pictures and skips text and empty files', () => {
    const data = {
      items: [
        item('string', 'text/plain', null),
        item('file', 'image/png', file),
        item('file', 'application/pdf', file),
        item('file', 'image/png', null),
      ],
    } as unknown as DataTransfer;
    expect(imagesFromClipboard(data)).toEqual([file]);
  });

  it('handles a missing clipboard', () => {
    expect(imagesFromClipboard(null)).toEqual([]);
  });
});

describe('readAsBase64', () => {
  it('returns the content without the data prefix', async () => {
    expect(await readAsBase64(new Blob(['hi'], { type: 'image/png' }))).toBe('aGk=');
  });
});
