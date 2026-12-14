/**
 * Project root: the nearest directory, from `startDir` upwards, that holds either
 * an existing notes storage or a `.git` entry (a directory, or a file in a worktree).
 * Falls back to `startDir` itself.
 */
export declare function findProjectRoot(startDir: string): string;
