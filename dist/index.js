// src/core/http.middleware.ts
import { readFile as readFile3 } from "node:fs/promises";

// src/shared/note.errors.ts
var UkazkaError = class extends Error {
  code;
  constructor(code, message) {
    super(message);
    this.name = new.target.name;
    this.code = code;
  }
};
var InvalidTransitionError = class extends UkazkaError {
  constructor(id, from, action) {
    super("invalid_transition", `Note #${id} is "${from}": action "${action}" is not allowed`);
  }
};
var NoteValidationError = class extends UkazkaError {
  constructor(message) {
    super("bad_request", message);
  }
};
var NoteNotFoundError = class extends UkazkaError {
  constructor(id) {
    super("not_found", `Note #${id} not found`);
  }
};

// src/shared/protocol.constant.ts
var API_PREFIX = "/__ukazka";
var STORAGE_DIR = ".ukazka";
var NOTES_DIR = "notes";
var ATTACHMENTS_DIR = "attachments";
var DEFAULT_PORT = 4747;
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
var SERVER_LIMITS = {
  /** Open event streams (`/api/events`); further ones get 503. */
  eventStreams: 32,
  /** Request bodies being read and handled at the same time; further requests wait. */
  concurrentBodies: 4,
  /** Requests that may wait for a body place; beyond that they get 503. */
  bodyQueue: 32,
  /** Time a client gets to deliver a request body. */
  bodyReadMs: 1e4,
  /** Notes in the storage; creating more is refused. */
  notes: 5e3
};
var ATTACHMENT_FILE_PATTERN = /^\d+-\d+\.(png|jpg|webp|gif)$/;
var LOCAL_HOSTNAME_PATTERN = /^(localhost|127\.0\.0\.1|\[::1\]|([a-z0-9-]+\.)+localhost)$/i;

// src/shared/note-transition.util.ts
var TRANSITIONS = {
  start: { from: ["open", "question"], to: "in_progress" },
  resolve: { from: ["open", "in_progress", "question"], to: "review" },
  ask: { from: ["open", "in_progress"], to: "question" },
  reply: {
    from: ["open", "in_progress", "question"],
    to: (from) => from === "question" ? "open" : from
  },
  edit: { from: ["open"], to: "open" },
  accept: { from: ["review"], to: "done" },
  reopen: { from: ["review", "done", "dismissed"], to: "open" },
  dismiss: { from: ["open", "in_progress", "question", "review"], to: "dismissed" }
};
function nextStatus(from, action) {
  const rule = TRANSITIONS[action];
  if (!rule.from.includes(from)) return null;
  return typeof rule.to === "function" ? rule.to(from) : rule.to;
}
function requireText(text) {
  const trimmed = text.trim();
  if (trimmed.length === 0) throw new NoteValidationError("Text is required");
  if (trimmed.length > LIMITS.textChars) {
    throw new NoteValidationError(`Text is longer than ${LIMITS.textChars} characters`);
  }
  return trimmed;
}
function userMessage(kind, text, context) {
  const message = { author: "user", kind, text, at: context.at };
  if (context.attachments?.length) message.attachments = context.attachments;
  return message;
}
function agentMessage(kind, text, context) {
  return { author: "agent", agent: context.agent ?? "agent", kind, text, at: context.at };
}
function createNote(id, input, context) {
  return {
    id,
    status: "open",
    page: input.page,
    viewport: input.viewport,
    anchor: input.anchor,
    thread: [userMessage("comment", requireText(input.text), context)],
    createdAt: context.at,
    updatedAt: context.at
  };
}
function applyAction(note, action, context) {
  const status = nextStatus(note.status, action.type);
  if (status === null) throw new InvalidTransitionError(note.id, note.status, action.type);
  const thread = [...note.thread];
  switch (action.type) {
    case "start":
      break;
    case "resolve": {
      const message = agentMessage("resolution", requireText(action.text), context);
      if (action.files?.length) message.files = action.files;
      thread.push(message);
      break;
    }
    case "ask":
      thread.push(agentMessage("question", requireText(action.text), context));
      break;
    case "reply":
      thread.push(userMessage("reply", requireText(action.text), context));
      break;
    case "reopen":
      thread.push(userMessage("reopen", requireText(action.text), context));
      break;
    case "edit": {
      const first = thread[0];
      if (first?.kind !== "comment") throw new NoteValidationError("Note has no comment to edit");
      thread[0] = { ...first, text: requireText(action.text) };
      break;
    }
    case "accept":
      thread.push(userMessage("accept", "", context));
      break;
    case "dismiss":
      thread.push(userMessage("dismiss", "", context));
      break;
  }
  return { ...note, status, thread, updatedAt: context.at };
}

// src/shared/sanitize-text.util.ts
var UNSAFE_CLASS = "\\p{Cc}\\p{Cf}\\u2028\\u2029\\ufe00-\\ufe0f\\u{e0000}-\\u{e007f}\\u{e0100}-\\u{e01ef}";
var UNSAFE = new RegExp(`[${UNSAFE_CLASS}]`, "gu");
var UNSAFE_EXCEPT_LINE_FEED = new RegExp(`(?!\\n)[${UNSAFE_CLASS}]`, "gu");
var UNSAFE_PROBE = new RegExp(`[${UNSAFE_CLASS}]`, "u");
function hasControlChars(value) {
  return UNSAFE_PROBE.test(value);
}

// src/shared/source-path.util.ts
var MAX_PATH_LENGTH = 1024;
var MAX_SEGMENT_LENGTH = 255;
var SEGMENT_PATTERN = /^[\p{L}\p{M}\p{N}._@()+[\]-]+(?: [\p{L}\p{M}\p{N}._@()+[\]-]+)*$/u;
var DOTS_ONLY_PATTERN = /^\.+$/;
function isSafeSourcePath(path) {
  if (path.length === 0 || path.length > MAX_PATH_LENGTH) return false;
  return path.split("/").every(
    (segment) => segment.length <= MAX_SEGMENT_LENGTH && SEGMENT_PATTERN.test(segment) && !DOTS_ONLY_PATTERN.test(segment)
  );
}

// src/shared/version.constant.ts
var VERSION = "0.1.0";

// src/core/attachment.repository.ts
import { mkdir as mkdir2, unlink as unlink2 } from "node:fs/promises";
import { join as join2 } from "node:path";

// src/core/atomic-write.util.ts
import { randomBytes } from "node:crypto";
import { rename, unlink, writeFile } from "node:fs/promises";
async function writeFileAtomic(path, data) {
  const temporary = `${path}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`;
  try {
    await writeFile(temporary, data);
    await rename(temporary, path);
  } catch (error) {
    await unlink(temporary).catch(() => void 0);
    throw error;
  }
}

// src/core/storage.util.ts
import { constants } from "node:fs";
import { lstat, mkdir, readFile, writeFile as writeFile2 } from "node:fs/promises";
import { join } from "node:path";
function storagePath(root, ...parts) {
  return join(root, STORAGE_DIR, ...parts);
}
async function assertStorageNotLinked(root) {
  for (const path of [
    storagePath(root),
    storagePath(root, NOTES_DIR),
    storagePath(root, ATTACHMENTS_DIR)
  ]) {
    const info = await lstat(path).catch((error) => {
      if (error.code === "ENOENT" || error.code === "ENOTDIR") return null;
      throw error;
    });
    if (info?.isSymbolicLink()) {
      throw new UkazkaError(
        "forbidden",
        `${path} is a symbolic link; ukazka does not follow links in its storage. Remove the link or use --root for another project folder`
      );
    }
  }
}
async function ensureStorage(root) {
  await assertStorageNotLinked(root);
  await mkdir(storagePath(root), { recursive: true });
  await writeFile2(storagePath(root, ".gitignore"), "*\n", { flag: "wx" }).catch((error) => {
    if (error.code !== "EEXIST") throw error;
  });
}
var StorageLinkError = class extends Error {
  constructor(path) {
    super(`${path} is not a regular file`);
    this.name = "StorageLinkError";
  }
};
async function statStorageFile(path) {
  const info = await lstat(path);
  if (!info.isFile()) throw new StorageLinkError(path);
  return info;
}
async function readStorageFile(path) {
  try {
    return await readFile(path, { flag: constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) });
  } catch (error) {
    if (error.code === "ELOOP") throw new StorageLinkError(path);
    throw error;
  }
}

// src/core/attachment.repository.ts
function nextAttachmentIndex(note) {
  let max = 0;
  for (const message of note.thread) {
    for (const attachment of message.attachments ?? []) {
      const match = /^\d+-(\d+)\./.exec(attachment.file);
      if (match?.[1]) max = Math.max(max, Number(match[1]));
    }
  }
  return max + 1;
}
function createAttachmentRepository(root, onWarning) {
  const refused = /* @__PURE__ */ new Set();
  const dir = storagePath(root, ATTACHMENTS_DIR);
  const isValidName = (file) => ATTACHMENT_FILE_PATTERN.test(file);
  const pathOf = (file) => {
    if (!isValidName(file)) throw new Error(`Invalid attachment name: ${file}`);
    return join2(dir, file);
  };
  async function read(file) {
    const path = pathOf(file);
    try {
      await statStorageFile(path);
      return await readStorageFile(path);
    } catch (error) {
      if (error.code === "ENOENT") return null;
      if (!(error instanceof StorageLinkError)) throw error;
      if (!refused.has(file)) {
        refused.add(file);
        onWarning?.(`refusing ${file}: symlink`);
      }
      return null;
    }
  }
  async function remove(files) {
    await Promise.all(
      files.filter(isValidName).map((file) => unlink2(pathOf(file)).catch(() => void 0))
    );
  }
  async function save(noteId, startIndex, images) {
    if (images.length === 0) return [];
    await ensureStorage(root);
    await mkdir2(dir, { recursive: true });
    const saved = images.map((image, offset) => ({
      file: `${noteId}-${startIndex + offset}.${image.ext}`,
      mime: image.mime,
      bytes: image.bytes.length
    }));
    try {
      await Promise.all(
        saved.map(
          (attachment, index) => writeFileAtomic(pathOf(attachment.file), images[index]?.bytes ?? Buffer.alloc(0))
        )
      );
    } catch (error) {
      await remove(saved.map((attachment) => attachment.file));
      throw error;
    }
    return saved;
  }
  return { save, remove, read, isValidName, pathOf };
}

// src/core/attachment-decode.util.ts
var BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;
var MAX_BASE64_CHARS = Math.ceil(LIMITS.attachmentBytes / 3) * 4;
function startsWith(bytes, signature, offset = 0) {
  return signature.every((value, index) => bytes[offset + index] === value);
}
function sniffImage(bytes) {
  if (startsWith(bytes, [137, 80, 78, 71, 13, 10, 26, 10])) {
    return { mime: "image/png", ext: "png" };
  }
  if (startsWith(bytes, [255, 216, 255])) return { mime: "image/jpeg", ext: "jpg" };
  if (startsWith(bytes, [82, 73, 70, 70]) && startsWith(bytes, [87, 69, 66, 80], 8)) {
    return { mime: "image/webp", ext: "webp" };
  }
  if (startsWith(bytes, [71, 73, 70, 56, 55, 97]) || startsWith(bytes, [71, 73, 70, 56, 57, 97])) {
    return { mime: "image/gif", ext: "gif" };
  }
  return null;
}
function decodeAttachments(uploads) {
  if (uploads === void 0) return [];
  if (!Array.isArray(uploads)) throw new UkazkaError("bad_request", "attachments must be an array");
  if (uploads.length > LIMITS.attachmentsPerMessage) {
    throw new UkazkaError(
      "too_large",
      `At most ${LIMITS.attachmentsPerMessage} attachments per message`
    );
  }
  return uploads.map((item) => {
    const data = item.dataBase64;
    if (typeof data !== "string" || !BASE64_PATTERN.test(data) || data.length % 4 !== 0) {
      throw new UkazkaError("bad_request", "Attachment is not valid base64");
    }
    if (data.length > MAX_BASE64_CHARS) {
      throw new UkazkaError("too_large", "Attachment is larger than the limit");
    }
    const bytes = Buffer.from(data, "base64");
    if (bytes.length > LIMITS.attachmentBytes) {
      throw new UkazkaError("too_large", "Attachment is larger than the limit");
    }
    const kind = sniffImage(bytes);
    if (!kind)
      throw new UkazkaError(
        "unsupported_media",
        "Attachment is not a PNG, JPEG, WebP or GIF image"
      );
    return { ...kind, bytes };
  });
}

// src/core/http-request.util.ts
var STATUS_BY_CODE = {
  bad_request: 400,
  forbidden: 403,
  not_found: 404,
  invalid_transition: 409,
  too_large: 413,
  unsupported_media: 415,
  internal: 500
};
var RequestLimitError = class extends UkazkaError {
  status;
  constructor(status, code, message) {
    super(code, message);
    this.status = status;
  }
};
var MAX_BODY_BYTES = LIMITS.jsonBytes + LIMITS.attachmentsPerMessage * (Math.ceil(LIMITS.attachmentBytes / 3) * 4 + 64);
var LOOPBACK_ADDRESSES = /* @__PURE__ */ new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
function isLoopbackAddress(address) {
  return address !== void 0 && LOOPBACK_ADDRESSES.has(address);
}
var FORWARDING_HEADERS = [
  "x-forwarded-for",
  "x-forwarded-host",
  "x-forwarded-proto",
  "forwarded",
  "via",
  "x-real-ip",
  "cf-connecting-ip",
  "true-client-ip"
];
function isForwardedRequest(headers) {
  return FORWARDING_HEADERS.some((name) => headers[name] !== void 0);
}
var HOST_HEADER_PATTERN = /^(\[::1\]|[a-z0-9.-]+)(?::(\d{1,5}))?$/i;
function parseLocalHost(value) {
  if (!value) return null;
  const match = HOST_HEADER_PATTERN.exec(value);
  const hostname = match?.[1]?.toLowerCase();
  if (!match || !hostname || !LOCAL_HOSTNAME_PATTERN.test(hostname)) return null;
  const port = match[2];
  if (port !== void 0 && Number(port) > 65535) return null;
  return { hostname, port };
}
function isLocalHostHeader(value) {
  return parseLocalHost(value) !== null;
}
function normalizeOrigin(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}
function isJsonContentType(value) {
  return value?.split(";", 1)[0]?.trim().toLowerCase() === "application/json";
}
function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Length", Buffer.byteLength(payload));
  res.end(payload);
}
function sendError(res, error, onUnexpected) {
  const known = error instanceof UkazkaError;
  if (!known) onUnexpected?.(error);
  const code = known ? error.code : "internal";
  const body = {
    error: { code, message: known ? error.message : "Internal error" }
  };
  if (res.headersSent) {
    res.end();
    return;
  }
  const status = error instanceof RequestLimitError ? error.status : STATUS_BY_CODE[code];
  if (code === "too_large" || status === 408 || status === 503)
    res.setHeader("Connection", "close");
  sendJson(res, status, body);
}
function readBody(req, maxBytes, timeoutMs = SERVER_LIMITS.bodyReadMs) {
  return new Promise((resolve2, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      req.pause();
      reject(new RequestLimitError(408, "bad_request", "The request body took too long to arrive"));
    }, timeoutMs);
    timer.unref();
    const declared = Number(req.headers["content-length"]);
    if (Number.isFinite(declared) && declared > maxBytes) {
      reject(new UkazkaError("too_large", "Request body is too large"));
      return;
    }
    const chunks = [];
    let total = 0;
    const onData = (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        cleanup();
        req.pause();
        reject(new UkazkaError("too_large", "Request body is too large"));
        return;
      }
      chunks.push(chunk);
    };
    const onEnd = () => {
      cleanup();
      resolve2(Buffer.concat(chunks));
    };
    const onError = (error) => {
      cleanup();
      reject(error);
    };
    function cleanup() {
      clearTimeout(timer);
      req.off("data", onData);
      req.off("end", onEnd);
      req.off("error", onError);
    }
    req.on("data", onData);
    req.on("end", onEnd);
    req.on("error", onError);
  });
}
function parseJson(body) {
  try {
    return JSON.parse(body.toString("utf8"));
  } catch {
    throw new NoteValidationError("Body is not valid JSON");
  }
}

// src/core/note.repository.ts
import { mkdir as mkdir3, open as open2, readdir, unlink as unlink4 } from "node:fs/promises";

// src/core/note-lock.util.ts
import { randomUUID } from "node:crypto";
import { open, readFile as readFile2, stat, unlink as unlink3 } from "node:fs/promises";
var REAPER_SUFFIX = ".reaper";
var sleep = (ms) => new Promise((resolve2) => setTimeout(resolve2, ms));
var isMissing = (error) => error.code === "ENOENT";
async function ageOf(path) {
  try {
    return Date.now() - (await stat(path)).mtimeMs;
  } catch (error) {
    if (isMissing(error)) return null;
    throw error;
  }
}
var CLOCK_SKEW_MS = 1e3;
var isStale = (age, staleMs) => age < -CLOCK_SKEW_MS || age > staleMs;
async function acquireReaper(reaperPath, staleMs) {
  try {
    await (await open(reaperPath, "wx")).close();
    return true;
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    const reaperAge = await ageOf(reaperPath);
    if (reaperAge !== null && isStale(reaperAge, staleMs))
      await unlink3(reaperPath).catch(() => void 0);
    return false;
  }
}
async function dropIfStale(lockPath, staleMs, beforeRemove) {
  const firstLook = await ageOf(lockPath);
  if (firstLook === null) return true;
  if (!isStale(firstLook, staleMs)) return false;
  const reaperPath = `${lockPath}${REAPER_SUFFIX}`;
  if (!await acquireReaper(reaperPath, staleMs)) return false;
  try {
    await beforeRemove?.();
    const secondLook = await ageOf(lockPath);
    if (secondLook === null) return true;
    if (!isStale(secondLook, staleMs)) return false;
    await unlink3(lockPath).catch((error) => {
      if (!isMissing(error)) throw error;
    });
    return true;
  } finally {
    await unlink3(reaperPath).catch(() => void 0);
  }
}
async function withFileLock(path, task, options = {}) {
  const { timeoutMs = 2e3, staleMs = 1e4, retryMs = 25 } = options;
  const lockPath = `${path}.lock`;
  const token = randomUUID();
  const deadline = Date.now() + timeoutMs;
  for (; ; ) {
    try {
      const handle = await open(lockPath, "wx");
      try {
        await handle.writeFile(JSON.stringify({ pid: process.pid, at: Date.now(), token }));
      } catch (writeError) {
        await unlink3(lockPath).catch(() => void 0);
        throw writeError;
      } finally {
        await handle.close();
      }
      break;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      if (await dropIfStale(lockPath, staleMs)) continue;
      if (Date.now() >= deadline) {
        throw new UkazkaError(
          "internal",
          `Note is locked by another process (${lockPath}); try again`
        );
      }
      await sleep(retryMs);
    }
  }
  try {
    return await task();
  } finally {
    await releaseIfOwn(lockPath, token);
  }
}
async function releaseIfOwn(lockPath, token) {
  try {
    const current = JSON.parse(await readFile2(lockPath, "utf8"));
    if (current.token !== token) return;
  } catch {
    return;
  }
  await unlink3(lockPath).catch(() => void 0);
}

// src/core/note-shape.util.ts
var STATUSES = [
  "open",
  "in_progress",
  "question",
  "review",
  "done",
  "dismissed"
];
var AUTHORS = ["user", "agent"];
var KINDS = [
  "comment",
  "reply",
  "reopen",
  "accept",
  "dismiss",
  "question",
  "resolution"
];
var MIMES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function bad(path, expected) {
  throw new Error(`${path} must be ${expected}`);
}
function record(value, path) {
  if (!isRecord(value)) bad(path, "an object");
  return value;
}
function str(value, path) {
  if (typeof value !== "string") bad(path, "a string");
  return value;
}
function num(value, path) {
  if (typeof value !== "number" || !Number.isFinite(value)) bad(path, "a finite number");
  return value;
}
function strings(value, path) {
  if (!Array.isArray(value)) bad(path, "a list");
  return value.map((item, index) => str(item, `${path}[${index}]`));
}
function stringMap(value, path) {
  for (const [key, item] of Object.entries(record(value, path))) str(item, `${path}.${key}`);
}
function optional(o, key, path, check) {
  const value = o[key];
  if (value !== void 0 && value !== null) check(value, `${path}.${key}`);
}
function source(value, path) {
  const o = record(value, path);
  str(o.file, `${path}.file`);
  num(o.line, `${path}.line`);
  num(o.column, `${path}.column`);
}
function checkAnchor(value) {
  const o = record(value, "anchor");
  str(o.selector, "anchor.selector");
  strings(o.path, "anchor.path");
  str(o.tag, "anchor.tag");
  const rect = record(o.rect, "anchor.rect");
  for (const key of ["x", "y", "width", "height"]) num(rect[key], `anchor.rect.${key}`);
  optional(o, "id", "anchor", str);
  optional(o, "role", "anchor", str);
  optional(o, "label", "anchor", str);
  optional(o, "text", "anchor", str);
  optional(o, "classes", "anchor", strings);
  optional(o, "components", "anchor", strings);
  optional(o, "attrs", "anchor", stringMap);
  optional(o, "styles", "anchor", stringMap);
  optional(o, "source", "anchor", source);
  optional(o, "sourceNearest", "anchor", (v, p) => {
    source(v, p);
    num(record(v, p).distance, `${p}.distance`);
  });
  optional(o, "sourceIndex", "anchor", num);
}
function checkAttachment(value, path) {
  const o = record(value, path);
  if (!ATTACHMENT_FILE_PATTERN.test(str(o.file, `${path}.file`))) {
    bad(`${path}.file`, "a generated attachment name");
  }
  if (!MIMES.includes(str(o.mime, `${path}.mime`))) bad(`${path}.mime`, "an image type");
  num(o.bytes, `${path}.bytes`);
}
function checkMessage(value, path) {
  const o = record(value, path);
  if (!AUTHORS.includes(o.author)) bad(`${path}.author`, "user or agent");
  if (!KINDS.includes(o.kind)) bad(`${path}.kind`, "a known message kind");
  str(o.text, `${path}.text`);
  str(o.at, `${path}.at`);
  optional(o, "agent", path, str);
  optional(o, "files", path, strings);
  optional(o, "attachments", path, (v, p) => {
    if (!Array.isArray(v)) bad(p, "a list");
    v.forEach((item, index) => {
      checkAttachment(item, `${p}[${index}]`);
    });
  });
}
function assertNoteShape(value, expectedId) {
  const note = record(value, "note");
  if (note.id !== expectedId) throw new Error("id does not match the file name");
  if (!STATUSES.includes(note.status)) throw new Error("unknown status");
  str(note.createdAt, "createdAt");
  str(note.updatedAt, "updatedAt");
  const page = record(note.page, "page");
  str(page.url, "page.url");
  str(page.path, "page.path");
  optional(page, "title", "page", str);
  const viewport = record(note.viewport, "viewport");
  for (const key of ["width", "height", "dpr"]) num(viewport[key], `viewport.${key}`);
  checkAnchor(note.anchor);
  if (!Array.isArray(note.thread) || note.thread.length === 0) throw new Error("empty thread");
  note.thread.forEach((message, index) => {
    checkMessage(message, `thread[${index}]`);
  });
  return note;
}

// src/core/note.repository.ts
var FILE_PATTERN = /^(\d+)\.json$/;
var TRUSTED_AFTER_MS = 2e3;
var queues = /* @__PURE__ */ new Map();
function fileName(id) {
  return `${String(id).padStart(4, "0")}.json`;
}
function parseNote(text, expectedId) {
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    return "malformed";
  }
  try {
    return assertNoteShape(json, expectedId);
  } catch {
    return "invalid";
  }
}
function createNoteRepository(options) {
  const { root } = options;
  const dir = storagePath(root, NOTES_DIR);
  const reported = /* @__PURE__ */ new Set();
  const warn = options.onWarning ?? ((message) => process.stderr.write(`ukazka: ${message}
`));
  const pathOf = (id) => storagePath(root, NOTES_DIR, fileName(id));
  async function names() {
    await assertStorageNotLinked(root);
    const entries = await readdir(dir).catch((error) => {
      if (error.code === "ENOENT") return [];
      throw error;
    });
    return entries.flatMap((name) => {
      const match = FILE_PATTERN.exec(name);
      return match?.[1] ? [{ id: Number(match[1]), name }] : [];
    });
  }
  const scanned = /* @__PURE__ */ new Map();
  async function readOne(id, name, useCache = false) {
    const path = storagePath(root, NOTES_DIR, name);
    let text;
    let signature;
    try {
      const info = await statStorageFile(path);
      signature = `${name}:${info.mtimeMs}:${info.size}:${info.ino}`;
      const cached = scanned.get(id);
      const settled = Date.now() - info.mtimeMs > TRUSTED_AFTER_MS;
      if (useCache && settled && cached?.signature === signature) return cached.note;
      text = (await readStorageFile(path)).toString("utf8");
    } catch (error) {
      if (error.code === "ENOENT") {
        scanned.delete(id);
        return null;
      }
      if (error instanceof StorageLinkError) {
        scanned.delete(id);
        reportOnce(`${name}:link`, `skipping ${name}: symlink`);
        return null;
      }
      throw error;
    }
    const note = parseStored(text, id, name, signature);
    scanned.set(id, { signature, note });
    return note;
  }
  function parseStored(text, id, name, signature) {
    if (text.length === 0) return null;
    const parsed = parseNote(text, id);
    if (typeof parsed !== "string") return parsed;
    reportOnce(signature, `skipping ${name}: ${parsed}`);
    return null;
  }
  function reportOnce(key, message) {
    if (reported.has(key)) return;
    reported.add(key);
    warn(message);
  }
  async function list() {
    const found = await names();
    const notes = await Promise.all(found.map(({ id, name }) => readOne(id, name, true)));
    const present = new Set(found.map(({ id }) => id));
    for (const id of scanned.keys()) if (!present.has(id)) scanned.delete(id);
    return notes.filter((note) => note !== null).sort((a, b) => a.id - b.id);
  }
  async function get(id) {
    await assertStorageNotLinked(root);
    const note = await readOne(id, fileName(id));
    if (!note) throw new NoteNotFoundError(id);
    return note;
  }
  async function create(build) {
    await ensureStorage(root);
    await mkdir3(dir, { recursive: true });
    const existing = await names();
    const maxNotes = options.maxNotes ?? SERVER_LIMITS.notes;
    if (existing.length >= maxNotes) {
      throw new UkazkaError(
        "too_large",
        `The storage already holds ${maxNotes} notes, which is the limit; remove old files from .ukazka/notes first`
      );
    }
    let id = existing.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    for (; ; ) {
      try {
        const handle = await open2(pathOf(id), "wx");
        await handle.close();
        break;
      } catch (error) {
        if (error.code !== "EEXIST") throw error;
        id += 1;
      }
    }
    try {
      const note = await build(id);
      if (note.id !== id) throw new Error(`Built note has id ${note.id}, expected ${id}`);
      await writeFileAtomic(pathOf(id), `${JSON.stringify(note, null, 2)}
`);
      return note;
    } catch (error) {
      await unlink4(pathOf(id)).catch(() => void 0);
      throw error;
    }
  }
  async function update(id, change) {
    const path = pathOf(id);
    const locked = async () => {
      const current = await get(id);
      const next = await change(current);
      if (next.id !== id) throw new UkazkaError("internal", "Update must keep the note id");
      await writeFileAtomic(path, `${JSON.stringify(next, null, 2)}
`);
      return next;
    };
    const run = async () => {
      await get(id);
      return withFileLock(path, locked, options.lock);
    };
    const previous = queues.get(path) ?? Promise.resolve();
    const result = previous.then(run, run);
    const tail = result.catch(() => void 0);
    queues.set(path, tail);
    try {
      return await result;
    } finally {
      if (queues.get(path) === tail) queues.delete(path);
    }
  }
  return { list, get, create, update };
}

// src/core/note-events.service.ts
import { watch } from "node:fs";
import { mkdir as mkdir4, stat as stat2 } from "node:fs/promises";
function createNoteEventsService(options) {
  const pollMs = options.pollMs ?? 2e3;
  const debounceMs = options.debounceMs ?? 25;
  const repository = createNoteRepository({
    root: options.root,
    ...options.onWarning ? { onWarning: options.onWarning } : {}
  });
  const watchFn = options.watchFn ?? watch;
  const dir = storagePath(options.root, NOTES_DIR);
  const warn = options.onWarning ?? ((message) => process.stderr.write(`ukazka: ${message}
`));
  const reported = /* @__PURE__ */ new Map();
  const listeners = /* @__PURE__ */ new Set();
  const known = /* @__PURE__ */ new Map();
  let started = null;
  let closed = false;
  let watcher = null;
  let watchedDir = null;
  let poll = null;
  let pending = null;
  let scanning = null;
  let rescanRequested = false;
  function reportOnce(kind, error, what) {
    const message = `${what}: ${error instanceof Error ? error.message : String(error)}`;
    if (reported.get(kind) === message) return;
    reported.set(kind, message);
    warn(message);
  }
  function dropWatcher() {
    watcher?.close();
    watcher = null;
    watchedDir = null;
  }
  async function ensureWatcher() {
    if (closed) return;
    const info = await stat2(dir).catch(() => null);
    if (!info) {
      dropWatcher();
      return;
    }
    const identity = `${info.ino}:${info.birthtimeMs}`;
    if (watcher && watchedDir === identity) return;
    dropWatcher();
    try {
      const next = watchFn(dir, schedule);
      next.on("error", (error) => {
        reportOnce("watch", error, "file watcher failed, replacing it");
        if (watcher === next) dropWatcher();
      });
      watcher = next;
      watchedDir = identity;
      reported.delete("watch");
    } catch (error) {
      reportOnce("watch", error, "cannot watch the notes directory, polling only");
    }
  }
  function emit(event) {
    for (const listener of [...listeners]) {
      try {
        listener(event);
      } catch {
      }
    }
  }
  async function scanOnce(announce) {
    const notes = await repository.list();
    const seen = /* @__PURE__ */ new Set();
    for (const note of notes) {
      seen.add(note.id);
      const serialised = JSON.stringify(note);
      if (known.get(note.id) === serialised) continue;
      known.set(note.id, serialised);
      if (announce) emit({ type: "upsert", note });
    }
    for (const id of [...known.keys()]) {
      if (seen.has(id)) continue;
      known.delete(id);
      if (announce) emit({ type: "remove", id });
    }
  }
  function rescan() {
    if (closed) return Promise.resolve();
    if (scanning) {
      rescanRequested = true;
      return scanning;
    }
    scanning = (async () => {
      try {
        do {
          rescanRequested = false;
          try {
            await scanOnce(true);
            reported.delete("scan");
          } catch (error) {
            reportOnce("scan", error, "cannot read the notes directory");
          }
          await ensureWatcher();
        } while (rescanRequested && !closed);
      } finally {
        scanning = null;
      }
    })();
    return scanning;
  }
  function schedule() {
    if (closed || pending) return;
    pending = setTimeout(() => {
      pending = null;
      void rescan();
    }, debounceMs);
    pending.unref();
  }
  async function start() {
    await assertStorageNotLinked(options.root);
    await mkdir4(dir, { recursive: true });
    await scanOnce(false);
    if (closed) return;
    await ensureWatcher();
    poll = setInterval(schedule, pollMs);
    poll.unref();
    schedule();
  }
  function ensureStarted() {
    if (closed) return Promise.resolve();
    started ??= start().catch((error) => {
      started = null;
      reportOnce("start", error, "cannot start watching the notes directory");
      throw error;
    });
    return started;
  }
  return {
    ensureStarted,
    subscribe(listener) {
      listeners.add(listener);
      void ensureStarted().catch(() => void 0);
      return () => {
        listeners.delete(listener);
      };
    },
    async subscribeWithSnapshot(listener) {
      await ensureStarted();
      const snapshot = [...known.entries()].sort(([a], [b]) => a - b);
      if (!closed) {
        for (const [, serialised] of snapshot) {
          listener({ type: "upsert", note: JSON.parse(serialised) });
        }
        listeners.add(listener);
      }
      return () => {
        listeners.delete(listener);
      };
    },
    async close() {
      closed = true;
      listeners.clear();
      if (pending) clearTimeout(pending);
      if (poll) clearInterval(poll);
      watcher?.close();
      await started?.catch(() => void 0);
      await scanning;
    }
  };
}

// src/core/note-validation.util.ts
var MAX_URL = 2048;
var MAX_LABEL = 500;
var MAX_TOKEN = 200;
var MAX_LIST = 64;
var MAX_ATTRS = 16;
var MAX_STYLES = 64;
var MAX_NUMBER = 1e7;
function fail(message) {
  throw new NoteValidationError(message);
}
function asObject(value, path) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    fail(`${path} must be an object`);
  }
  return value;
}
function isAbsent(value) {
  return value === void 0 || value === null;
}
function asString(value, path, max) {
  if (typeof value !== "string") fail(`${path} must be a string`);
  if (value.length > max) fail(`${path} is longer than ${max} characters`);
  return value;
}
function asLine(value, path, max) {
  const text = asString(value, path, max);
  if (hasControlChars(text)) fail(`${path} must not contain control characters or line breaks`);
  return text;
}
function optLine(o, key, path, max) {
  const value = o[key];
  return isAbsent(value) ? void 0 : asLine(value, `${path}.${key}`, max);
}
function optString(o, key, path, max) {
  const value = o[key];
  return isAbsent(value) ? void 0 : asString(value, `${path}.${key}`, max);
}
function asNumber(value, path, min, max, int = false) {
  if (typeof value !== "number" || !Number.isFinite(value)) fail(`${path} must be a finite number`);
  if (value < min || value > max) fail(`${path} is out of range`);
  if (int && !Number.isInteger(value)) fail(`${path} must be an integer`);
  return value;
}
function asStringList(value, path, maxItems, maxItem, single = false) {
  if (!Array.isArray(value)) fail(`${path} must be an array`);
  if (value.length > maxItems) fail(`${path} has more than ${maxItems} items`);
  const read = single ? asLine : asString;
  return value.map((item, index) => read(item, `${path}[${index}]`, maxItem));
}
function asStringRecord(value, path, maxKeys, maxKey, maxValue) {
  const o = asObject(value, path);
  const entries = Object.entries(o);
  if (entries.length > maxKeys) fail(`${path} has more than ${maxKeys} entries`);
  return Object.fromEntries(
    entries.map(([key, item]) => [
      asString(key, `${path} key`, maxKey),
      asString(item, `${path}.${key}`, maxValue)
    ])
  );
}
function parseSource(value, path) {
  const o = asObject(value, path);
  return {
    file: asString(o.file, `${path}.file`, MAX_URL),
    line: asNumber(o.line, `${path}.line`, 0, MAX_NUMBER, true),
    column: asNumber(o.column, `${path}.column`, 0, MAX_NUMBER, true)
  };
}
function parseRect(value, path) {
  const o = asObject(value, path);
  const coordinate = (key) => asNumber(o[key], `${path}.${key}`, -MAX_NUMBER, MAX_NUMBER);
  return {
    x: coordinate("x"),
    y: coordinate("y"),
    width: coordinate("width"),
    height: coordinate("height")
  };
}
function parsePage(value) {
  const o = asObject(value, "page");
  const page = {
    url: asLine(o.url, "page.url", MAX_URL),
    path: asLine(o.path, "page.path", MAX_URL)
  };
  const title = optLine(o, "title", "page", MAX_LABEL);
  if (title !== void 0) page.title = title;
  return page;
}
function parseViewport(value) {
  const o = asObject(value, "viewport");
  return {
    width: asNumber(o.width, "viewport.width", 0, 1e5),
    height: asNumber(o.height, "viewport.height", 0, 1e5),
    dpr: asNumber(o.dpr, "viewport.dpr", 0, 16)
  };
}
function parseAnchor(value) {
  const o = asObject(value, "anchor");
  const anchor = {
    selector: asLine(o.selector, "anchor.selector", MAX_URL),
    path: asStringList(o.path, "anchor.path", MAX_LIST, MAX_TOKEN, true),
    tag: asLine(o.tag, "anchor.tag", MAX_TOKEN),
    rect: parseRect(o.rect, "anchor.rect")
  };
  const id = optLine(o, "id", "anchor", MAX_TOKEN);
  if (id !== void 0) anchor.id = id;
  const role = optString(o, "role", "anchor", MAX_TOKEN);
  if (role !== void 0) anchor.role = role;
  const label = optString(o, "label", "anchor", MAX_LABEL);
  if (label !== void 0) anchor.label = label;
  if (!isAbsent(o.text)) {
    anchor.text = asString(o.text, "anchor.text", 1e5).slice(0, LIMITS.anchorTextChars);
  }
  if (!isAbsent(o.classes))
    anchor.classes = asStringList(o.classes, "anchor.classes", MAX_LIST, MAX_TOKEN, true);
  if (!isAbsent(o.components)) {
    anchor.components = asStringList(o.components, "anchor.components", MAX_LIST, MAX_TOKEN, true);
  }
  if (!isAbsent(o.attrs)) {
    anchor.attrs = asStringRecord(o.attrs, "anchor.attrs", MAX_ATTRS, MAX_TOKEN, MAX_URL);
  }
  if (!isAbsent(o.styles)) {
    anchor.styles = asStringRecord(o.styles, "anchor.styles", MAX_STYLES, MAX_TOKEN, MAX_LABEL);
  }
  if (!isAbsent(o.source)) {
    const source2 = parseSource(o.source, "anchor.source");
    if (isSafeSourcePath(source2.file)) anchor.source = source2;
  }
  if (!isAbsent(o.sourceNearest)) {
    const near = asObject(o.sourceNearest, "anchor.sourceNearest");
    const nearest = {
      ...parseSource(near, "anchor.sourceNearest"),
      distance: asNumber(near.distance, "anchor.sourceNearest.distance", 0, MAX_NUMBER, true)
    };
    if (isSafeSourcePath(nearest.file)) anchor.sourceNearest = nearest;
  }
  if (!isAbsent(o.sourceIndex)) {
    anchor.sourceIndex = asNumber(o.sourceIndex, "anchor.sourceIndex", 0, MAX_NUMBER, true);
  }
  return anchor;
}
function parseUploads(value, path) {
  if (isAbsent(value)) return void 0;
  if (!Array.isArray(value)) fail(`${path} must be an array`);
  if (value.length > LIMITS.attachmentsPerMessage) {
    throw new UkazkaError(
      "too_large",
      `At most ${LIMITS.attachmentsPerMessage} attachments per message`
    );
  }
  return value.map((item, index) => {
    const o = asObject(item, `${path}[${index}]`);
    return {
      mime: asString(o.mime, `${path}[${index}].mime`, MAX_TOKEN),
      dataBase64: asString(o.dataBase64, `${path}[${index}].dataBase64`, Number.MAX_SAFE_INTEGER)
    };
  });
}
function parseCreateNoteInput(raw) {
  const o = asObject(raw, "body");
  const input = {
    text: asString(o.text, "text", Number.MAX_SAFE_INTEGER),
    page: parsePage(o.page),
    viewport: parseViewport(o.viewport),
    anchor: parseAnchor(o.anchor)
  };
  const attachments = parseUploads(o.attachments, "attachments");
  if (attachments) input.attachments = attachments;
  return input;
}
var USER_ACTION_TYPES = ["accept", "reopen", "reply", "edit", "dismiss"];
var AGENT_ACTION_TYPES = ["start", "resolve", "ask"];
function parseUserAction(raw) {
  const o = asObject(raw, "body");
  const type = o.type;
  if (typeof type === "string" && AGENT_ACTION_TYPES.includes(type)) {
    throw new UkazkaError("forbidden", `Action "${type}" is available to the agent only`);
  }
  if (typeof type !== "string" || !USER_ACTION_TYPES.includes(type)) fail("Unknown action type");
  const text = () => asString(o.text, "text", Number.MAX_SAFE_INTEGER);
  switch (type) {
    case "reopen":
    case "reply": {
      const attachments = parseUploads(o.attachments, "attachments");
      return attachments ? { type, text: text(), attachments } : { type, text: text() };
    }
    case "edit":
      return { type, text: text() };
    case "accept":
      return { type };
    default:
      return { type: "dismiss" };
  }
}

// src/core/overlay-file.util.ts
import { dirname, join as join3 } from "node:path";
import { fileURLToPath } from "node:url";
function defaultOverlayFile() {
  return join3(dirname(fileURLToPath(import.meta.url)), "overlay.js");
}

// src/core/storage-sweep.util.ts
import { readdir as readdir2, stat as stat3, unlink as unlink5 } from "node:fs/promises";
import { join as join4 } from "node:path";
var STALE_LEFTOVER_MS = 6e4;
var RESERVATION = /^\d+\.json$/;
var isTemporary = (name) => name.endsWith(".tmp") || name.endsWith(REAPER_SUFFIX);
async function sweepDir(dir, removable) {
  const names = await readdir2(dir).catch(() => []);
  let removed = 0;
  for (const name of names) {
    const path = join4(dir, name);
    const info = await stat3(path).catch(() => null);
    if (!info?.isFile() || Date.now() - info.mtimeMs <= STALE_LEFTOVER_MS) continue;
    if (!removable(name, info.size)) continue;
    await unlink5(path).then(
      () => {
        removed += 1;
      },
      () => void 0
    );
  }
  return removed;
}
async function sweepStorage(root) {
  const inNotes = await sweepDir(
    storagePath(root, NOTES_DIR),
    (name, size) => isTemporary(name) || RESERVATION.test(name) && size === 0
  );
  const inAttachments = await sweepDir(storagePath(root, ATTACHMENTS_DIR), isTemporary);
  return inNotes + inAttachments;
}

// src/core/http.middleware.ts
var SSE_HEARTBEAT_MS = 25e3;
var CONTENT_TYPE_BY_EXT = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif"
};
function isInsidePrefix(url) {
  if (!url) return false;
  const path = url.split("?", 1)[0] ?? "";
  return path === API_PREFIX || path.startsWith(`${API_PREFIX}/`);
}
function describeFailure(error) {
  return error instanceof Error ? error.stack ?? String(error) : String(error);
}
function notFound() {
  throw new UkazkaError("not_found", "No such route");
}
function createUkazkaHandler(options) {
  const { root } = options;
  const overlayFile = options.overlayFile ?? defaultOverlayFile();
  const warn = (message) => process.stderr.write(`ukazka: ${message}
`);
  const notes = createNoteRepository({ root, onWarning: warn });
  const attachments = createAttachmentRepository(root, warn);
  const events = createNoteEventsService({ root, onWarning: warn });
  const streams = /* @__PURE__ */ new Set();
  void sweepStorage(root).catch(
    (error) => warn(`cleanup failed: ${describeFailure(error)}`)
  );
  let forwardedReported = false;
  function reportForwarded() {
    if (forwardedReported) return;
    forwardedReported = true;
    const notify = options.onForwardedRequest ?? (() => warn(
      "refused a request relayed by a tunnel or proxy; ukazka only works on this machine directly"
    ));
    notify();
  }
  let closed = false;
  let openStreams = 0;
  let activeBodies = 0;
  const waiting = [];
  const allowedOrigins = new Set(
    (options.allowedOrigins ?? []).flatMap((value) => {
      const origin = normalizeOrigin(value);
      return origin ? [origin] : [];
    })
  );
  function isAllowedOrigin(req, origin) {
    const normalized = normalizeOrigin(origin);
    if (normalized === null) return false;
    const scheme = req.socket.encrypted ? "https" : "http";
    const host = parseLocalHost(req.headers.host);
    const own = host && normalizeOrigin(`${scheme}://${host.hostname}${host.port ? `:${host.port}` : ""}`);
    return normalized === own || allowedOrigins.has(normalized);
  }
  async function withBodySlot(req, task) {
    if (activeBodies >= SERVER_LIMITS.concurrentBodies) {
      if (waiting.length >= SERVER_LIMITS.bodyQueue) {
        throw new RequestLimitError(503, "internal", "Too many requests in progress; try again");
      }
      await new Promise((resolve2) => waiting.push(resolve2));
    } else {
      activeBodies += 1;
    }
    try {
      if (!req.destroyed) await task();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else activeBodies -= 1;
    }
  }
  async function readJsonBody(req) {
    const raw = await readBody(req, MAX_BODY_BYTES);
    return { raw, value: parseJson(raw) };
  }
  function assertJsonSize(raw, uploads) {
    const payload = (uploads ?? []).reduce((sum, item) => sum + item.dataBase64.length, 0);
    if (raw.length - payload > LIMITS.jsonBytes) {
      throw new UkazkaError("too_large", `JSON body is larger than ${LIMITS.jsonBytes} bytes`);
    }
  }
  function createNoteRoute(req, res) {
    return withBodySlot(req, () => createNoteBody(req, res));
  }
  async function createNoteBody(req, res) {
    const { raw, value } = await readJsonBody(req);
    const input = parseCreateNoteInput(value);
    assertJsonSize(raw, input.attachments);
    const images = decodeAttachments(input.attachments);
    const at = (/* @__PURE__ */ new Date()).toISOString();
    const note = await notes.create(async (id) => {
      const saved = await attachments.save(id, 1, images);
      try {
        return createNote(id, input, { at, attachments: saved });
      } catch (error) {
        await attachments.remove(saved.map((item) => item.file));
        throw error;
      }
    });
    sendJson(res, 201, { note });
  }
  function actionRoute(req, res, id) {
    return withBodySlot(req, () => actionBody(req, res, id));
  }
  async function actionBody(req, res, id) {
    const { raw, value } = await readJsonBody(req);
    const action = parseUserAction(value);
    const uploads = "attachments" in action ? action.attachments : void 0;
    assertJsonSize(raw, uploads);
    const images = decodeAttachments(uploads);
    const at = (/* @__PURE__ */ new Date()).toISOString();
    const note = await notes.update(id, async (current) => {
      const saved = await attachments.save(id, nextAttachmentIndex(current), images);
      try {
        return applyAction(current, action, { at, attachments: saved });
      } catch (error) {
        await attachments.remove(saved.map((item) => item.file));
        throw error;
      }
    });
    sendJson(res, 200, { note });
  }
  async function overlayRoute(res) {
    let bundle;
    try {
      bundle = await readFile3(overlayFile);
    } catch {
      throw new UkazkaError(
        "not_found",
        `Overlay bundle not found at ${overlayFile}. Run "pnpm build" first.`
      );
    }
    res.statusCode = 200;
    res.setHeader("Content-Type", "text/javascript; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Length", bundle.length);
    res.end(bundle);
  }
  async function attachmentRoute(res, encodedName) {
    let name;
    try {
      name = decodeURIComponent(encodedName);
    } catch {
      return notFound();
    }
    if (!attachments.isValidName(name)) return notFound();
    await assertStorageNotLinked(root);
    const bytes = await attachments.read(name).catch(() => null);
    if (bytes === null) return notFound();
    res.statusCode = 200;
    res.setHeader(
      "Content-Type",
      CONTENT_TYPE_BY_EXT[name.slice(name.lastIndexOf(".") + 1)] ?? "application/octet-stream"
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
    res.setHeader("Cache-Control", "private, max-age=60");
    res.setHeader("Content-Length", bytes.length);
    res.end(bytes);
  }
  async function eventsRoute(req, res) {
    let unsubscribe = null;
    let heartbeat = null;
    let released = false;
    if (openStreams >= SERVER_LIMITS.eventStreams) {
      throw new RequestLimitError(503, "internal", "Too many open event streams");
    }
    openStreams += 1;
    const release = () => {
      if (released) return;
      released = true;
      openStreams -= 1;
      if (heartbeat) clearInterval(heartbeat);
      unsubscribe?.();
      streams.delete(res);
    };
    req.once("close", release);
    res.once("close", release);
    await events.ensureStarted();
    if (closed) return notFound();
    if (released || req.destroyed) return;
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no"
    });
    res.write(": connected\n\n");
    streams.add(res);
    heartbeat = setInterval(() => res.write(": ping\n\n"), SSE_HEARTBEAT_MS);
    heartbeat.unref();
    const stop = await events.subscribeWithSnapshot((event) => {
      res.write(`event: note
data: ${JSON.stringify(event)}

`);
    });
    unsubscribe = stop;
    if (released) stop();
  }
  async function dispatch(req, res) {
    if (!isLoopbackAddress(req.socket?.remoteAddress)) {
      throw new UkazkaError("forbidden", "Only requests from this machine are accepted");
    }
    if (isForwardedRequest(req.headers)) {
      reportForwarded();
      throw new UkazkaError(
        "forbidden",
        "Forwarded requests are not accepted; ukazka does not work through a tunnel or proxy"
      );
    }
    if (!isLocalHostHeader(req.headers.host)) {
      throw new UkazkaError("forbidden", "Host is not allowed");
    }
    const origin = req.headers.origin;
    const originAllowed = origin !== void 0 && isAllowedOrigin(req, origin);
    if (originAllowed) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
    }
    const method = req.method ?? "GET";
    if (origin !== void 0 && !originAllowed) {
      throw new UkazkaError("forbidden", "Origin is not allowed");
    }
    const site = req.headers["sec-fetch-site"];
    if ((site === "cross-site" || site === "same-site") && !originAllowed) {
      throw new UkazkaError("forbidden", "Cross-site requests are not allowed");
    }
    if (method === "OPTIONS") {
      res.statusCode = 204;
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
      res.setHeader("Access-Control-Max-Age", "600");
      res.end();
      return;
    }
    if (method !== "GET" && method !== "HEAD" && !isJsonContentType(req.headers["content-type"])) {
      throw new UkazkaError("unsupported_media", "Content-Type must be application/json");
    }
    const url = new URL(req.url ?? "/", "http://localhost");
    const route = url.pathname.slice(API_PREFIX.length) || "/";
    if (method === "GET") {
      if (route === "/overlay.js") return overlayRoute(res);
      if (route === "/api/health") return sendJson(res, 200, { name: "ukazka", version: VERSION });
      if (route === "/api/notes") return sendJson(res, 200, { notes: await notes.list() });
      if (route === "/api/events") return eventsRoute(req, res);
      const file = /^\/api\/attachments\/([^/]+)$/.exec(route);
      if (file?.[1]) return attachmentRoute(res, file[1]);
    } else if (method === "POST") {
      if (route === "/api/notes") return createNoteRoute(req, res);
      const action = /^\/api\/notes\/(\d+)\/actions$/.exec(route);
      if (action?.[1]) return actionRoute(req, res, Number(action[1]));
    }
    return notFound();
  }
  return {
    handle(req, res, next) {
      if (!isInsidePrefix(req.url)) {
        if (next) return next();
        res.statusCode = 404;
        res.end();
        return;
      }
      dispatch(req, res).catch((error) => {
        const gone = res.destroyed || req.socket?.destroyed === true || error?.code === "ECONNRESET";
        if (gone && !(error instanceof UkazkaError)) return;
        sendError(res, error, (e) => warn(describeFailure(e)));
      });
    },
    async close() {
      closed = true;
      for (const stream of streams) stream.end();
      streams.clear();
      await events.close();
    }
  };
}

// src/core/project-root.util.ts
import { existsSync } from "node:fs";
import { dirname as dirname2, join as join5, resolve } from "node:path";
function findProjectRoot(startDir) {
  const start = resolve(startDir);
  let dir = start;
  for (; ; ) {
    if (existsSync(join5(dir, STORAGE_DIR, NOTES_DIR)) || existsSync(join5(dir, ".git"))) return dir;
    const parent = dirname2(dir);
    if (parent === dir) return start;
    dir = parent;
  }
}

// src/core/standalone.server.ts
import { createServer } from "node:http";
var LOOPBACK = "127.0.0.1";
async function startStandaloneServer(options) {
  const handler = createUkazkaHandler(options);
  const server = createServer((req, res) => handler.handle(req, res));
  try {
    await new Promise((resolve2, reject) => {
      server.once("error", reject);
      server.listen(options.port ?? DEFAULT_PORT, LOOPBACK, () => {
        server.off("error", reject);
        resolve2();
      });
    });
  } catch (error) {
    await handler.close();
    throw error;
  }
  const port = server.address().port;
  return {
    url: `http://${LOOPBACK}:${port}`,
    port,
    async close() {
      await handler.close();
      server.closeAllConnections();
      await new Promise((resolve2) => server.close(() => resolve2()));
    }
  };
}
export {
  SSE_HEARTBEAT_MS,
  createUkazkaHandler,
  findProjectRoot,
  startStandaloneServer
};
//# sourceMappingURL=index.js.map
