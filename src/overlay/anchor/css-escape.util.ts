/** `CSS.escape` with a manual fallback (follows the CSSOM serialization algorithm). */
export function cssEscape(value: string): string {
  const native = typeof CSS !== 'undefined' ? CSS.escape : undefined;
  if (typeof native === 'function') return native.call(CSS, value);
  return escapeManually(value);
}

function escapeManually(value: string): string {
  let out = '';
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    const char = value.charAt(i);
    if (code === 0) {
      out += '�';
    } else if (code <= 0x1f || code === 0x7f) {
      out += `\\${code.toString(16)} `;
    } else if (i === 0 && code >= 0x30 && code <= 0x39) {
      out += `\\${code.toString(16)} `;
    } else if (i === 1 && code >= 0x30 && code <= 0x39 && value.charCodeAt(0) === 0x2d) {
      out += `\\${code.toString(16)} `;
    } else if (i === 0 && value.length === 1 && code === 0x2d) {
      out += `\\${char}`;
    } else if (
      code >= 0x80 ||
      code === 0x2d ||
      code === 0x5f ||
      (code >= 0x30 && code <= 0x39) ||
      (code >= 0x41 && code <= 0x5a) ||
      (code >= 0x61 && code <= 0x7a)
    ) {
      out += char;
    } else {
      out += `\\${char}`;
    }
  }
  return out;
}
