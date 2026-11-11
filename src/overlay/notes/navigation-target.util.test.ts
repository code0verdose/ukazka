import { describe, expect, it } from 'vitest';
import type { PageRef } from '../../shared';
import { navigationTarget } from './navigation-target.util';

const origin = 'http://localhost:5180';
const page = (url: string, path: string): PageRef => ({ url, path });

describe('navigationTarget', () => {
  it('keeps the full address of a page on this origin, query included', () => {
    expect(navigationTarget(page(`${origin}/pricing?plan=pro`, '/pricing'), origin)).toBe(
      `${origin}/pricing?plan=pro`,
    );
  });

  it('falls back to the path on this origin when the stored address is from elsewhere', () => {
    expect(navigationTarget(page('http://localhost:3000/pricing', '/pricing'), origin)).toBe(
      `${origin}/pricing`,
    );
  });

  it('never leaves the origin, whatever the note says', () => {
    expect(navigationTarget(page('javascript:alert(1)', '//evil.example/x'), origin)).toBeNull();
    expect(
      navigationTarget(page('https://evil.example/', 'https://evil.example/'), origin),
    ).toBeNull();
  });

  it('refuses an unreadable address', () => {
    expect(navigationTarget(page('::', ''), origin)).toBeNull();
  });
});
