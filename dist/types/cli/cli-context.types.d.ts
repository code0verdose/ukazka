/** Everything a command needs from the outside world; injected so commands run without a process. */
export interface CliContext {
    stdout: {
        write(text: string): unknown;
    };
    stderr: {
        write(text: string): unknown;
    };
    cwd: string;
    env: Readonly<Record<string, string | undefined>>;
    /** Home directory, used by `init --global` only. */
    homeDir: string;
    /** Aborting it stops a long-running command (`serve`). */
    signal?: AbortSignal;
}
