// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { frame } from '../inspect/inspect.test-helpers';
import { NotesTransportError } from '../transport';
import { NOTES_STRINGS } from './notes.strings.constant';
import { PANEL_WIDTH } from './notes.styles';
import {
  type FakeTransport,
  fakeTransport,
  makeNote,
  mountNotes,
  tick,
} from './notes.test-helpers';

let bundle: ReturnType<typeof mountNotes>;
let transport: FakeTransport;

const root = () => bundle.ctx.root;
const panel = () => root().querySelector<HTMLElement>('aside.np') as HTMLElement;
const tabs = () => Array.from(root().querySelectorAll<HTMLButtonElement>('[role=tab]'));
const rows = () => Array.from(root().querySelectorAll<HTMLElement>('.np-list > li'));
const rowIds = () => rows().map((row) => row.querySelector('.row-id')?.textContent);

async function start(notes = sample(), open = true) {
  transport = fakeTransport(notes);
  bundle = mountNotes(transport);
  if (open) bundle.ctx.store.set({ panel: 'notes' });
  await tick();
}

function sample() {
  return [
    makeNote(1, 'open'),
    makeNote(2, 'review', '/other'),
    makeNote(3, 'in_progress'),
    makeNote(4, 'question'),
    makeNote(5, 'done', '/', {
      updatedAt: '2026-11-11T10:05:00.000Z',
      thread: [
        { author: 'user', kind: 'comment', text: 'fix it', at: '2026-11-11T10:00:00.000Z' },
        {
          author: 'agent',
          agent: 'claude',
          kind: 'resolution',
          text: 'Reduced padding to 8px',
          files: ['src/card.tsx', 'src/card.css'],
          at: '2026-11-11T10:04:00.000Z',
        },
        { author: 'user', kind: 'accept', text: '', at: '2026-11-11T10:05:00.000Z' },
      ],
    }),
    makeNote(6, 'dismissed', '/', { updatedAt: '2026-11-11T10:09:00.000Z' }),
  ];
}

beforeEach(() => {
  document.body.innerHTML = Array.from(
    { length: 6 },
    (_, i) => `<div id="target-${i + 1}"></div>`,
  ).join('');
  (window as unknown as { happyDOM: { setURL(u: string): void } }).happyDOM.setURL(
    'http://localhost:5180/',
  );
});

afterEach(() => {
  bundle?.destroy();
});

describe('opening', () => {
  it('is closed and inert until the notes panel is asked for', async () => {
    await start(sample(), false);
    expect(panel().dataset.open).toBe('false');
    expect(panel().hasAttribute('inert')).toBe(true);
    bundle.ctx.store.set({ panel: 'notes' });
    expect(panel().dataset.open).toBe('true');
    expect(panel().hasAttribute('inert')).toBe(false);
    expect(bundle.ctx.host.style.getPropertyValue('--uk-inset-right')).toBe(`${PANEL_WIDTH}px`);
    bundle.ctx.store.set({ panel: 'layers' });
    expect(bundle.ctx.host.style.getPropertyValue('--uk-inset-right')).toBe('0px');
  });

  it('closes with its button and when the mode ends', async () => {
    await start();
    root().querySelector<HTMLButtonElement>('.np-close')?.click();
    expect(bundle.ctx.store.get().panel).toBe('none');
    bundle.ctx.store.set({ panel: 'notes' });
    bundle.ctx.store.set({ mode: 'off' });
    expect(panel().dataset.open).toBe('false');
  });

  it('is a named complementary region with real buttons', async () => {
    await start();
    expect(panel().getAttribute('aria-label')).toBe(NOTES_STRINGS.panel);
    expect(root().querySelector('.np-close')?.localName).toBe('button');
    expect(root().querySelectorAll('.np-list')[0]?.localName).toBe('ul');
  });
});

describe('tabs', () => {
  it('shows the active notes by default and the history on the second tab', async () => {
    await start();
    expect(tabs().map((t) => t.getAttribute('aria-selected'))).toEqual(['true', 'false']);
    expect(rowIds()).toEqual(['#1', '#2', '#3', '#4']);
    tabs()[1]?.click();
    expect(tabs().map((t) => t.getAttribute('aria-selected'))).toEqual(['false', 'true']);
    expect(rowIds()).toEqual(['#6', '#5']);
  });

  it('counts the notes of each tab', async () => {
    await start();
    expect(tabs().map((t) => t.querySelector('.np-count')?.textContent)).toEqual(['4', '2']);
  });

  it('is a tablist; arrows move between tabs and focus follows', async () => {
    await start();
    expect(root().querySelector('[role=tablist]')?.getAttribute('aria-label')).toBe(
      NOTES_STRINGS.tabs,
    );
    const [first, second] = tabs() as [HTMLButtonElement, HTMLButtonElement];
    expect(first.tabIndex).toBe(0);
    expect(second.tabIndex).toBe(-1);
    first.focus();
    first.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
    );
    expect(second.getAttribute('aria-selected')).toBe('true');
    expect(root().activeElement).toBe(second);
    second.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
    );
    expect(first.getAttribute('aria-selected')).toBe('true');
    first.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }),
    );
    expect(second.getAttribute('aria-selected')).toBe('true');
    second.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }),
    );
    expect(first.getAttribute('aria-selected')).toBe('true');
    first.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }),
    );
    expect(second.getAttribute('aria-selected')).toBe('true');
    const other = new KeyboardEvent('keydown', { key: 'a', bubbles: true, cancelable: true });
    second.dispatchEvent(other);
    expect(other.defaultPrevented).toBe(false);
  });

  it('the panel of tabs is labelled by the selected tab', async () => {
    await start();
    expect(root().querySelector('[role=tabpanel]')?.getAttribute('aria-labelledby')).toBe(
      'np-tab-active',
    );
    tabs()[1]?.click();
    expect(root().querySelector('[role=tabpanel]')?.getAttribute('aria-labelledby')).toBe(
      'np-tab-history',
    );
  });
});

describe('rows', () => {
  it('shows number, status with a word, the start of the text, the anchor and the page', async () => {
    await start();
    const row = rows()[1] as HTMLElement;
    expect(row.querySelector('.row-id')?.textContent).toBe('#2');
    expect(row.querySelector('.st-label')?.textContent).toBe(NOTES_STRINGS.status.review);
    expect(row.querySelector('.row-text')?.textContent).toBe('note 2');
    expect(row.querySelector('.row-anchor')?.textContent).toBe('div#target-2');
    expect(row.querySelector('.row-page')?.textContent).toBe('/other');
  });

  it('keeps the text of a remark as text', async () => {
    await start([
      makeNote(1, 'open', '/', {
        thread: [{ author: 'user', kind: 'comment', text: '<b>x</b>', at: 'a' }],
      }),
    ]);
    expect(rows()[0]?.querySelector('.row-text')?.textContent).toBe('<b>x</b>');
    expect(rows()[0]?.querySelector('b')).toBeNull();
  });

  it('history shows the answer of the agent and the changed files', async () => {
    await start();
    tabs()[1]?.click();
    const done = rows()[1] as HTMLElement;
    expect(done.querySelector('.row-answer-text')?.textContent).toBe('Reduced padding to 8px');
    expect(Array.from(done.querySelectorAll('.row-files li')).map((li) => li.textContent)).toEqual([
      'src/card.tsx',
      'src/card.css',
    ]);
    expect(rows()[0]?.querySelector('.row-answer')).toBeNull();
  });

  it('marks a note of this page whose element is gone, and only that note', async () => {
    document.getElementById('target-1')?.remove();
    await start();
    const marked = rows().filter((row) => row.querySelector('.row-missing'));
    expect(marked.map((row) => row.querySelector('.row-id')?.textContent)).toEqual(['#1']);
    expect(marked[0]?.querySelector('.row-missing')?.textContent).toBe(
      NOTES_STRINGS.elementMissing,
    );
  });

  it('updates a row in place when the agent reports, keeping the others', async () => {
    await start();
    const untouched = rows()[0];
    transport.emit({
      type: 'upsert',
      note: makeNote(3, 'review', '/', { updatedAt: '2026-11-11T11:00:00.000Z' }),
    });
    expect(rows()[0]).toBe(untouched);
    expect(rows()[2]?.querySelector('.st-label')?.textContent).toBe(NOTES_STRINGS.status.review);
  });

  it('moves a accepted note from the active list to the history', async () => {
    await start();
    transport.emit({
      type: 'upsert',
      note: makeNote(2, 'done', '/other', { updatedAt: '2026-11-11T11:00:00.000Z' }),
    });
    expect(rowIds()).toEqual(['#1', '#3', '#4']);
    expect(tabs()[1]?.querySelector('.np-count')?.textContent).toBe('3');
  });
});

describe('states', () => {
  it('shows a skeleton and a status message while loading', async () => {
    transport = fakeTransport();
    transport.impl.list = () => new Promise(() => {});
    bundle = mountNotes(transport);
    bundle.ctx.store.set({ panel: 'notes' });
    expect(root().querySelector('.np-skeleton')?.hasAttribute('hidden')).toBe(false);
    expect(root().querySelector('.np-skeleton')?.getAttribute('aria-hidden')).toBe('true');
    expect(root().querySelector('[role=status].uk-sr')?.textContent).toBe(NOTES_STRINGS.loading);
    expect(root().querySelector('.np-list')?.hasAttribute('hidden')).toBe(true);
  });

  it('says the list is empty on each tab', async () => {
    await start([]);
    const empty = root().querySelector<HTMLElement>('.np-empty') as HTMLElement;
    expect(empty.hidden).toBe(false);
    expect(empty.textContent).toBe(NOTES_STRINGS.emptyActive);
    tabs()[1]?.click();
    expect(empty.textContent).toBe(NOTES_STRINGS.emptyHistory);
  });

  it('shows the error with a retry that loads again', async () => {
    transport = fakeTransport([makeNote(1)]);
    transport.impl.list = async () => {
      throw new NotesTransportError('network', 'down');
    };
    bundle = mountNotes(transport);
    bundle.ctx.store.set({ panel: 'notes' });
    await tick();
    const failure = root().querySelector<HTMLElement>('.np-state') as HTMLElement;
    expect(failure.hidden).toBe(false);
    expect(failure.textContent).toContain(NOTES_STRINGS.loadError);

    transport.impl.list = async () => [makeNote(1)];
    failure.querySelector('button')?.click();
    await tick();
    expect(failure.hidden).toBe(true);
    expect(rowIds()).toEqual(['#1']);
  });

  it('tells that the connection is lost without dropping the list', async () => {
    await start();
    transport.impl.list = async () => {
      throw new NotesTransportError('network', 'down');
    };
    document.dispatchEvent(new Event('visibilitychange'));
    await tick();
    expect(root().querySelector<HTMLElement>('.np-offline')?.hidden).toBe(false);
    expect(rows()).toHaveLength(4);
  });
});

describe('going to a note', () => {
  it('scrolls to the element and opens the conversation', async () => {
    await start();
    const element = document.getElementById('target-1') as HTMLElement;
    const scroll = vi.fn();
    element.scrollIntoView = scroll;
    rows()[0]?.querySelector('button')?.click();
    expect(scroll).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    expect(root().querySelector('[role=dialog]')?.getAttribute('aria-label')).toBe(
      NOTES_STRINGS.threadDialog(1),
    );
    await frame();
  });

  it('opens the conversation of a note whose element is gone, without a pin', async () => {
    document.getElementById('target-1')?.remove();
    await start();
    rows()[0]?.querySelector('button')?.click();
    expect(root().querySelector('[role=dialog]')).not.toBeNull();
    expect(root().querySelector('.win-missing')?.textContent).toBe(
      NOTES_STRINGS.elementNotFoundNotice,
    );
  });

  it('opens the history entry, and can return it to work', async () => {
    await start();
    tabs()[1]?.click();
    rows()[1]?.querySelector('button')?.click();
    const labels = Array.from(root().querySelectorAll('.win-actions button')).map(
      (b) => b.textContent,
    );
    expect(labels).toEqual([NOTES_STRINGS.actions.reopenFromHistory]);
  });
});
