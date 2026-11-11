// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { frame, setRect } from '../inspect/inspect.test-helpers';
import { SIZES } from '../shell/metrics.constant';
import { NOTES_STRINGS } from './notes.strings.constant';
import {
  addressSettled,
  type FakeTransport,
  fakeTransport,
  makeNote,
  mountNotes,
  tick,
} from './notes.test-helpers';

let bundle: ReturnType<typeof mountNotes>;
let transport: FakeTransport;

const root = () => bundle.ctx.root;
const pins = () => Array.from(root().querySelectorAll<HTMLButtonElement>('.pin'));
const visiblePins = () => pins().filter((pin) => !pin.hidden);
const pin = (id: number) =>
  pins().find((p) => p.getAttribute('aria-label')?.startsWith(`Замечание ${id}:`));

function rect(id: number, x: number, y: number, width = 100, height = 40): void {
  setRect(document.getElementById(`target-${id}`) as Element, { x, y, width, height });
}

async function start(
  notes = [makeNote(1), makeNote(2, 'review'), makeNote(3, 'question', '/other')],
) {
  transport = fakeTransport(notes);
  bundle = mountNotes(transport);
  await tick();
  await frame();
}

beforeEach(() => {
  document.body.innerHTML = `
    <div id="target-1"></div><div id="target-2"></div><div id="target-3"></div>`;
  (window as unknown as { happyDOM: { setURL(u: string): void } }).happyDOM.setURL(
    'http://localhost:5180/',
  );
  rect(1, 100, 100);
  rect(2, 300, 200);
  rect(3, 500, 300);
});

afterEach(() => {
  bundle?.destroy();
});

describe('which pins are drawn', () => {
  it('draws pins for the active notes of this page while the mode is on', async () => {
    await start();
    expect(pins().map((p) => p.dataset.status)).toEqual(['open', 'review']);
  });

  it('draws nothing while the mode is off, and again when it is back, also while paused', async () => {
    await start();
    bundle.ctx.store.set({ mode: 'off' });
    expect(pins()).toHaveLength(0);
    bundle.ctx.store.set({ mode: 'paused' });
    expect(pins()).toHaveLength(2);
  });

  it('shows no pin for a done or removed note', async () => {
    await start([makeNote(1, 'done'), makeNote(2, 'dismissed')]);
    expect(pins()).toHaveLength(0);
  });

  it('follows the address of the page without a reload', async () => {
    await start();
    history.pushState({}, '', '/other');
    await addressSettled();
    await frame();
    expect(pins().map((p) => p.dataset.status)).toEqual(['question']);
  });
});

describe('looks', () => {
  it('names the pin by number and status', async () => {
    await start();
    expect(pin(1)?.getAttribute('aria-label')).toBe(
      NOTES_STRINGS.pinLabel(1, NOTES_STRINGS.status.open),
    );
  });

  it('each status has its own shape, not only its own color', async () => {
    await start([
      makeNote(1, 'open'),
      makeNote(2, 'in_progress'),
      makeNote(3, 'question'),
      makeNote(4, 'review'),
    ]);
    expect(pin(1)?.textContent).toBe('1');
    expect(pin(1)?.querySelector('.pin-ring')).toBeNull();
    expect(pin(2)?.textContent).toBe('2');
    expect(pin(2)?.querySelector('.pin-ring')).not.toBeNull();
    expect(pin(3)?.textContent).toBe('?');
    expect(pin(4)?.querySelector('svg')).not.toBeNull();
  });

  it('changes its look when the agent reports, without a reload', async () => {
    await start([makeNote(1, 'in_progress')]);
    expect(pin(1)?.dataset.status).toBe('in_progress');
    transport.emit({
      type: 'upsert',
      note: makeNote(1, 'review', '/', { updatedAt: '2026-11-11T11:00:00.000Z' }),
    });
    expect(pin(1)?.dataset.status).toBe('review');
    expect(pin(1)?.querySelector('svg')).not.toBeNull();
  });

  it('goes away when the note is accepted', async () => {
    await start([makeNote(2, 'review')]);
    transport.emit({
      type: 'upsert',
      note: makeNote(2, 'done', '/', { updatedAt: '2026-11-11T11:00:00.000Z' }),
    });
    expect(pins()).toHaveLength(0);
  });
});

describe('position', () => {
  it('sits on the top right corner of the element and follows it', async () => {
    await start();
    expect(pin(1)?.style.transform).toBe(
      `translate(${200 - SIZES.pin / 2}px, ${100 - SIZES.pin / 2}px)`,
    );
    rect(1, 100, 50);
    await frame();
    expect(pin(1)?.style.transform).toBe(
      `translate(${200 - SIZES.pin / 2}px, ${50 - SIZES.pin / 2}px)`,
    );
  });

  it('is not drawn when the element is off screen', async () => {
    await start();
    rect(1, 100, -500);
    await frame();
    expect(pin(1)?.hidden).toBe(true);
    rect(1, 100, 100);
    await frame();
    expect(pin(1)?.hidden).toBe(false);
  });

  it('is not drawn when the element is not found', async () => {
    document.getElementById('target-1')?.remove();
    await start();
    expect(visiblePins().map((p) => p.dataset.status)).toEqual(['review']);
  });

  it('is found again when the element shows up later', async () => {
    document.getElementById('target-1')?.remove();
    await start();
    const late = document.createElement('div');
    late.id = 'target-1';
    document.body.append(late);
    rect(1, 100, 100);
    await new Promise((resolve) => setTimeout(resolve, 200));
    await frame();
    expect(visiblePins()).toHaveLength(2);
  });

  it('does not cover another pin at the same corner', async () => {
    await start([makeNote(1), makeNote(2)]);
    rect(2, 100, 100);
    await frame();
    expect(pin(1)?.style.transform).not.toBe(pin(2)?.style.transform);
  });
});

describe('interaction', () => {
  it('opens the conversation on click', async () => {
    await start();
    pin(2)?.click();
    expect(root().querySelector('[role=dialog]')?.getAttribute('aria-label')).toBe(
      NOTES_STRINGS.threadDialog(2),
    );
  });

  it('are plain buttons', async () => {
    await start();
    expect(pins().every((p) => p.localName === 'button' && p.type === 'button')).toBe(true);
  });
});

describe('teardown', () => {
  it('destroy removes pins and windows', async () => {
    await start();
    pin(1)?.click();
    bundle.destroy();
    expect(root().querySelectorAll('.pin, [role=dialog]')).toHaveLength(0);
  });
});
