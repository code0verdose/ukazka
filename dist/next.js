// src/next/next.plugin.ts
import { fileURLToPath } from "node:url";

// src/core/project-root.util.ts
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

// src/shared/protocol.constant.ts
var STORAGE_DIR = ".ukazka";
var NOTES_DIR = "notes";
var LIMITS = {
  /** Characters in one message. */
  textChars: 4e3,
  /** JSON body without attachments. */
  jsonBytes: 256 * 1024,
  /** One attachment, decoded. */
  attachmentBytes: 8 * 1024 * 1024,
  attachmentsPerMessage: 4,
  /** Element text kept in the anchor. */
  anchorTextChars: 160
};

// src/shared/sanitize-text.util.ts
var UNSAFE_CLASS = "\\p{Cc}\\p{Cf}\\u2028\\u2029\\ufe00-\\ufe0f\\u{e0000}-\\u{e007f}\\u{e0100}-\\u{e01ef}";
var UNSAFE = new RegExp(`[${UNSAFE_CLASS}]`, "gu");
var UNSAFE_EXCEPT_LINE_FEED = new RegExp(`(?!\\n)[${UNSAFE_CLASS}]`, "gu");
var UNSAFE_PROBE = new RegExp(`[${UNSAFE_CLASS}]`, "u");

// src/core/project-root.util.ts
function findProjectRoot(startDir) {
  const start = resolve(startDir);
  let dir = start;
  for (; ; ) {
    if (existsSync(join(dir, STORAGE_DIR, NOTES_DIR)) || existsSync(join(dir, ".git"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return start;
    dir = parent;
  }
}

// src/next/next.plugin.ts
function withUkazka(config, phase, root = findProjectRoot(process.cwd())) {
  if (phase !== "phase-development-server") return config;
  const hooks = config;
  const loaders = [
    { loader: fileURLToPath(new URL("./next-loader.cjs", import.meta.url)), options: { root } }
  ];
  const rules = { ...hooks.turbopack?.rules };
  for (const glob of ["*.js", "*.jsx", "*.tsx"]) {
    const previous = rules[glob];
    const rule = { condition: { not: "foreign" }, loaders };
    rules[glob] = previous === void 0 ? rule : [...Array.isArray(previous) ? previous : [previous], rule];
  }
  return {
    ...config,
    turbopack: { ...hooks.turbopack, rules },
    webpack(input, options) {
      const output = hooks.webpack?.(input, options) ?? input;
      if (options.dev)
        output.module.rules.push({
          test: /\.(?:jsx?|tsx)$/,
          exclude: /[\\/]node_modules[\\/]/,
          enforce: "pre",
          use: loaders
        });
      return output;
    }
  };
}
export {
  withUkazka
};
//# sourceMappingURL=next.js.map
