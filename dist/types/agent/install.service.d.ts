export declare const AGENTS_SECTION_START = "<!-- ukazka:start -->";
export declare const AGENTS_SECTION_END = "<!-- ukazka:end -->";
export interface InstallOptions {
    /** Project root: gets the project-level files and the storage directory. */
    root: string;
    /** Home directory for --global installs. Passed in so tests never touch the real one. */
    homeDir: string;
    /** Install for Claude Code. */
    claude: boolean;
    /** Install for Codex. */
    codex: boolean;
    /** Install into the home directory instead of the project. */
    global: boolean;
}
export interface InstallResult {
    /** Absolute paths of the files written (new or replaced), in write order. */
    written: string[];
    /** The part of `written` that existed with different content and was overwritten. */
    replaced: string[];
    /** Files that already had exactly the content to install; they were not touched. */
    unchanged: string[];
}
/**
 * Installs the agent scenario.
 * Project: a Claude skill in `.claude/skills/ukazka/` and a marked section in `AGENTS.md`.
 * Global: skills in `~/.claude/skills/ukazka/` and `~/.codex/skills/ukazka/`.
 */
export declare function installAgentCommands(options: InstallOptions): Promise<InstallResult>;
