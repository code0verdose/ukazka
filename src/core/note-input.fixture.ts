import type { AttachmentUpload, CreateNoteInput } from '../shared';

/** A valid creation payload for tests; `overrides` replace top-level fields. */
export function validCreateInput(overrides: Partial<CreateNoteInput> = {}): CreateNoteInput {
  return {
    text: 'Padding is too large',
    page: { url: 'http://localhost:5173/pricing', path: '/pricing', title: 'Pricing' },
    viewport: { width: 1440, height: 900, dpr: 2 },
    anchor: {
      selector: 'main > div.card',
      path: ['main', 'div.card'],
      tag: 'div',
      classes: ['card'],
      text: 'Pro plan',
      source: { file: 'src/plan-card.tsx', line: 42, column: 7 },
      rect: { x: 10, y: 20, width: 320, height: 412 },
      styles: { display: 'flex' },
    },
    ...overrides,
  };
}

const SIGNATURES = {
  png: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  jpeg: [0xff, 0xd8, 0xff, 0xe0],
  webp: [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50],
  gif: [0x47, 0x49, 0x46, 0x38, 0x39, 0x61],
  text: [0x68, 0x65, 0x6c, 0x6c, 0x6f],
} as const;

/** Bytes that start with the signature of the given file kind. */
export function imageBytes(kind: keyof typeof SIGNATURES, size = 32): Buffer {
  const bytes = Buffer.alloc(Math.max(size, SIGNATURES[kind].length));
  Buffer.from(SIGNATURES[kind]).copy(bytes);
  return bytes;
}

/** An upload; the declared mime is deliberately independent from the real content. */
export function upload(
  kind: keyof typeof SIGNATURES,
  mime = 'image/png',
  size = 32,
): AttachmentUpload {
  return { mime, dataBase64: imageBytes(kind, size).toString('base64') };
}
