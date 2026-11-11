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
    'src/pages/[id]/(group)/@slot/page.tsx',
    'src/pages/[...slug]/page.tsx',
    'src/c++/a_b-c.tsx',
    'src/页面/主页.tsx',
    'src/v1.2/a.tsx',
  ])('accepts %s', (path) => {
    expect(isSafeSourcePath(path)).toBe(true);
  });

  it.each([
    ['empty', ''],
    ['absolute', '/etc/passwd'],
    ['absolute with leading space', ' /etc/passwd'],
    ['absolute with backslash', '\\windows\\system32'],
    ['parent segment', '../secrets.tsx'],
    ['parent segment in the middle', 'src/../../secrets.tsx'],
    ['parent segment with backslash', 'src\\..\\..\\x.tsx'],
    ['trailing parent segment', 'src/..'],
    ['current directory segment', 'src/./a.tsx'],
    ['drive letter', 'C:/Users/x/a.tsx'],
    ['drive letter, lowercase, backslash', 'c:\\a.tsx'],
    ['file url', 'file:///etc/passwd'],
    ['http url', 'http://evil/x'],
    ['home directory', '~/.ssh/id_rsa'],
    ['environment variable', '$HOME/x'],
    ['percent-encoded parent', '%2e%2e/x'],
    ['parent with encoded slash', '..%2fx'],
    ['empty segment', 'a//b'],
    ['trailing slash', 'src/'],
    ['three dots', '.../x'],
    ['parent with trailing space', '.. /x'],
    ['parent with leading space', 'a/ ../x'],
    ['segment with leading space', 'src/ a.tsx'],
    ['segment with trailing space', 'src/a.tsx /b'],
    ['path with trailing space', 'src/a.tsx '],
    ['two dot leader', '‥/x'],
    ['fullwidth dots', '．．/x'],
    ['line feed', 'src/a.tsx\n#9 [open] /fake'],
    ['escape', 'src/\u001b[2J.tsx'],
    ['bidi override', 'src/\u202etsx.a'],
    ['NUL', 'src/a\u0000.tsx'],
    ['zero width space', 'src/a\u200b.tsx'],
    ['no-break space', 'src/a\u00a0b.tsx'],
    ['tab', 'src/a\tb.tsx'],
    ['backslash inside a segment', 'src/a\\b.tsx'],
    ['quote', 'src/a"b.tsx'],
    ['semicolon', 'src/a;b.tsx'],
    ['too long', `src/${'a'.repeat(1100)}.tsx`],
    ['segment too long', `src/${'a'.repeat(300)}/b.tsx`],
  ])('refuses %s', (_name, path) => {
    expect(isSafeSourcePath(path)).toBe(false);
  });
});
