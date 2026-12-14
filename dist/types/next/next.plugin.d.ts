/** Wrap a resolved Next config in the phase callback, preserving its public type. */
export declare function withUkazka<T extends object>(config: T, phase: string, root?: string): T;
