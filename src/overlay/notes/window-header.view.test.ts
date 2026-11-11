// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { createWindowHeader } from './window-header.view';

const FULL = 'examples/vite-react/src/components/hero.component.tsx:8';

describe('window header chip', () => {
  const header = createWindowHeader({
    summary: { name: 'Hero', place: FULL },
    onClose: () => {},
  });
  const chip = header.querySelector('.win-chip') as HTMLElement;

  it('shows the end of the path with the file name and line', () => {
    expect(header.querySelector('.win-chip-place')?.textContent).toBe(
      '…/components/hero.component.tsx:8',
    );
  });

  it('keeps the full path in the title', () => {
    expect(chip.title).toBe(`Hero ${FULL}`);
  });
});
