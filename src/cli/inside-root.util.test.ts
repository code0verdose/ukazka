import { describe, expect, it } from 'vitest';
import { isInsideRoot } from './inside-root.util';

describe('isInsideRoot', () => {
  it.each(['src/a.tsx', 'a.tsx', 'src/../a.tsx', 'a/b/../../c.tsx'])('accepts %s', (file) => {
    expect(isInsideRoot('/work/project', file)).toBe(true);
  });

  it.each(['../a.tsx', 'src/../../a.tsx', '/etc/passwd', '..', '.', ''])('refuses %j', (file) => {
    expect(isInsideRoot('/work/project', file)).toBe(false);
  });

  it('does not take a sibling folder with the same prefix for the root', () => {
    expect(isInsideRoot('/work/project', '../project-other/a.tsx')).toBe(false);
  });
});
