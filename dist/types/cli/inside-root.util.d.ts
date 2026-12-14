/**
 * True when `file`, taken relative to `root`, stays inside it and names something below it.
 * A second line of defence behind `isSafeSourcePath`: the agent opens whatever is printed.
 */
export declare function isInsideRoot(root: string, file: string): boolean;
