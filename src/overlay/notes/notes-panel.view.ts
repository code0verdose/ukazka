import type { Note } from '../../shared';
import { h } from '../shell/dom.util';
import { CLOSE_ICON, createIcon } from '../shell/icons.util';
import type { OverlayContext } from '../shell/overlay-context.types';
import type { AnchorIndex } from './anchor-index.service';
import { createKeyedList } from './keyed-list.util';
import { createNoteRow } from './note-row.view';
import type { NotesStore } from './notes.store';
import { NOTES_STRINGS } from './notes.strings.constant';
import { PANEL_WIDTH } from './notes.styles';
import { activeNotes, historyNotes, isActive } from './notes-selectors.util';

type Tab = 'active' | 'history';
const TABS: readonly Tab[] = ['active', 'history'];
const SKELETON_ROWS = 4;

/**
 * The list on the right: active notes and history, with a loading, an error and an empty state.
 * It is built once and updated in place, so keyboard focus stays on a row while updates arrive.
 */
export function mountNotesPanel(
  ctx: OverlayContext,
  notes: NotesStore,
  anchors: AnchorIndex,
  onOpen: (note: Note) => void,
): () => void {
  let tab: Tab = 'active';
  let open = false;

  const title = h('h2', { class: 'np-title' }, [NOTES_STRINGS.panel]);
  const offline = h('span', { class: 'np-offline', role: 'status', hidden: '' }, [
    NOTES_STRINGS.offline,
  ]);
  const close = h('button', { class: 'uk-iconbtn np-close', type: 'button' }, [
    createIcon('close', CLOSE_ICON),
  ]);
  close.setAttribute('aria-label', NOTES_STRINGS.panelClose);
  close.addEventListener('click', () => ctx.store.set({ panel: 'none' }));

  const tabButtons = new Map<Tab, HTMLButtonElement>();
  const counts = new Map<Tab, HTMLElement>();
  const tabLabels: Record<Tab, string> = {
    active: NOTES_STRINGS.tabActive,
    history: NOTES_STRINGS.tabHistory,
  };
  for (const id of TABS) {
    const count = h('span', { class: 'np-count uk-dim' });
    const button = h(
      'button',
      {
        class: 'np-tab',
        type: 'button',
        role: 'tab',
        id: `np-tab-${id}`,
        'aria-controls': 'np-view',
      },
      [tabLabels[id], count],
    );
    button.addEventListener('click', () => select(id, false));
    button.addEventListener('keydown', (event) => {
      const at = TABS.indexOf(id);
      const target =
        event.key === 'ArrowRight'
          ? TABS[(at + 1) % TABS.length]
          : event.key === 'ArrowLeft'
            ? TABS[(at + TABS.length - 1) % TABS.length]
            : event.key === 'Home'
              ? TABS[0]
              : event.key === 'End'
                ? TABS[TABS.length - 1]
                : undefined;
      if (!target) return;
      event.preventDefault();
      select(target, true);
    });
    tabButtons.set(id, button);
    counts.set(id, count);
  }
  const tablist = h('div', { class: 'np-tabs', role: 'tablist' }, [...tabButtons.values()]);
  tablist.setAttribute('aria-label', NOTES_STRINGS.tabs);

  const skeleton = h(
    'ul',
    { class: 'np-skeleton', 'aria-hidden': 'true' },
    Array.from({ length: SKELETON_ROWS }, () => h('li', { class: 'np-skeleton-row' })),
  );
  const loading = h('p', { class: 'uk-sr', role: 'status' }, [NOTES_STRINGS.loading]);
  const failure = h('div', { class: 'np-state' }, [
    h('p', { class: 'np-state-text', role: 'alert' }, [NOTES_STRINGS.loadError]),
  ]);
  const retry = h('button', { class: 'act', type: 'button' }, [NOTES_STRINGS.retry]);
  retry.addEventListener('click', () => void notes.reload());
  failure.append(retry);
  const empty = h('p', { class: 'np-empty' });
  const list = h('ul', { class: 'np-list' });
  const rows = createKeyedList<number>(list);

  const view = h('div', { class: 'np-view', role: 'tabpanel', id: 'np-view' }, [
    loading,
    skeleton,
    failure,
    empty,
    list,
  ]);

  const panel = h('aside', { class: 'np', 'data-open': 'false', inert: '' }, [
    h('header', { class: 'np-head' }, [title, offline, close]),
    tablist,
    view,
  ]);
  panel.setAttribute('aria-label', NOTES_STRINGS.panel);
  ctx.layers.panels.append(panel);

  function select(next: Tab, focus: boolean): void {
    tab = next;
    render();
    if (focus) tabButtons.get(next)?.focus();
  }

  function render(): void {
    for (const id of TABS) {
      const button = tabButtons.get(id) as HTMLButtonElement;
      const selected = id === tab;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
    }
    view.setAttribute('aria-labelledby', `np-tab-${tab}`);
    if (!open) return;

    const { notes: all, phase, online, path } = notes.store.get();
    const active = activeNotes(all);
    const history = historyNotes(all);
    const showCounts = phase === 'ready';
    (counts.get('active') as HTMLElement).textContent = showCounts ? String(active.length) : '';
    (counts.get('history') as HTMLElement).textContent = showCounts ? String(history.length) : '';
    offline.hidden = online || phase === 'error';

    loading.hidden = skeleton.hidden = phase !== 'loading';
    failure.hidden = phase !== 'error';
    const shown = phase === 'ready' ? (tab === 'active' ? active : history) : [];
    empty.hidden = phase !== 'ready' || shown.length > 0;
    empty.textContent = tab === 'active' ? NOTES_STRINGS.emptyActive : NOTES_STRINGS.emptyHistory;
    list.hidden = shown.length === 0;

    rows.update(
      shown.map((note) => {
        const onThisPage = note.page.path === path;
        const missing = onThisPage && isActive(note) && !anchors.find(note);
        return {
          key: note.id,
          signature: `${tab}|${note.updatedAt}|${note.status}|${onThisPage}|${missing}`,
          build: () =>
            createNoteRow(
              note,
              { onThisPage, missing, onOpen: () => onOpen(note) },
              tab === 'history',
            ),
        };
      }),
    );
  }

  function sync(): void {
    const { panel: name, mode } = ctx.store.get();
    const next = name === 'notes' && mode !== 'off';
    if (next === open) return;
    open = next;
    panel.dataset.open = String(open);
    if (open) panel.removeAttribute('inert');
    else panel.setAttribute('inert', '');
    ctx.setInset('right', open ? PANEL_WIDTH : 0);
    render();
  }

  const stops = [
    ctx.store.subscribe(sync),
    notes.store.subscribe(render),
    anchors.subscribe(render),
  ];
  sync();
  render();

  return () => {
    for (const stop of stops) stop();
    ctx.setInset('right', 0);
    panel.remove();
  };
}
