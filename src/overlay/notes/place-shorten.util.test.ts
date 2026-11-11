import { describe, expect, it } from 'vitest';
import { shortenPlace } from './place-shorten.util';

describe('shortenPlace', () => {
  it('keeps a short path as is', () => {
    expect(shortenPlace('src/card.tsx:12', 36)).toBe('src/card.tsx:12');
  });

  it('cuts the start and keeps the file name with the line', () => {
    expect(shortenPlace('examples/vite-react/src/components/hero.component.tsx:8', 36)).toBe(
      '…/components/hero.component.tsx:8',
    );
  });

  it('keeps whole directories only', () => {
    expect(shortenPlace('a/very-long-directory-name/b.tsx:3', 20)).toBe('…/b.tsx:3');
  });

  it('never drops the file name, even when it alone is too long', () => {
    expect(shortenPlace('src/some-really-long-file-name.component.tsx:120', 10)).toBe(
      '…/some-really-long-file-name.component.tsx:120',
    );
  });

  it('does not add an ellipsis to a bare file name', () => {
    expect(shortenPlace('some-really-long-file-name.component.tsx:120', 10)).toBe(
      'some-really-long-file-name.component.tsx:120',
    );
  });
});
