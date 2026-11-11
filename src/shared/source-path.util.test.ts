import { describe, expect, it } from 'vitest';
import { isSafeSourcePath } from './source-path.util';

describe('isSafeSourcePath', () => {
  it.each([
    'src/plan-card.tsx',
    'app/src/pages/pricing/page.tsx',
    'a.tsx',
    'src/.hidden/file.jsx',
    'src/dots..in..name.tsx',
    'src/папка/файл.tsx',
    'src/with space/a.tsx',
  ])('accepts %s', (path) => {
    expect(isSafeSourcePath(path)).toBe(true);
  });

  it.each([
    ['empty', ''],
    ['absolute', '/etc/passwd'],
    ['absolute with backslash', '\\windows\\system32'],
    ['parent segment', '../secrets.tsx'],
    ['parent segment in the middle', 'src/../../secrets.tsx'],
    ['parent segment with backslash', 'src\\..\\..\\x.tsx'],
    ['trailing parent segment', 'src/..'],
    ['drive letter', 'C:/Users/x/a.tsx'],
    ['drive letter, lowercase, backslash', 'c:\\a.tsx'],
    ['line feed', 'src/a.tsx\n#9 [open] /fake'],
    ['escape', 'src/\u001b[2J.tsx'],
    ['bidi override', 'src/\u202etsx.a'],
    ['NUL', 'src/a\u0000.tsx'],
  ])('refuses %s', (_name, path) => {
    expect(isSafeSourcePath(path)).toBe(false);
  });
});
