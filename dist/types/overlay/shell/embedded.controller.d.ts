/**
 * Entry of the embedded mode (a `<script>` served by the dev server). Runs only on local hosts, only
 * once per window, and only after the document is parsed.
 */
export declare function startEmbedded(script: HTMLScriptElement | null): void;
