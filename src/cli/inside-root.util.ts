import { isAbsolute, relative, resolve, sep } from 'node:path';

/**
 * True when `file`, taken relative to `root`, stays inside it and names something below it.
 * A second line of defence behind `isSafeSourcePath`: the agent opens whatever is printed.
 */
export function isInsideRoot(root: string, file: string): boolean {
  if (file.length === 0) return false;
  const path = relative(resolve(root), resolve(root, file));
  return path !== '' && path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path);
}
