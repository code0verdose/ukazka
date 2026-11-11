import { LIMITS } from '../../shared';

export const IMAGE_MIMES: readonly string[] = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
];

export type ImageProblem = 'type' | 'size' | 'count';

/** Why the picture cannot be attached, or null when it can. `count` is how many are attached already. */
export function checkImage(
  file: { type: string; size: number },
  count: number,
): ImageProblem | null {
  if (!IMAGE_MIMES.includes(file.type)) return 'type';
  if (count >= LIMITS.attachmentsPerMessage) return 'count';
  if (file.size > LIMITS.attachmentBytes) return 'size';
  return null;
}

/** Pictures in a paste, if any. Text pastes yield an empty list and are left to the field. */
export function imagesFromClipboard(data: DataTransfer | null): File[] {
  if (!data) return [];
  const files: File[] = [];
  for (const item of Array.from(data.items ?? [])) {
    if (item.kind !== 'file' || !item.type.startsWith('image/')) continue;
    const file = item.getAsFile();
    if (file) files.push(file);
  }
  return files;
}

/** Base64 of the file content, without the `data:` prefix. */
export function readAsBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error('read failed'));
    reader.onload = () => {
      const result = String(reader.result);
      resolve(result.slice(result.indexOf(',') + 1));
    };
    reader.readAsDataURL(file);
  });
}
