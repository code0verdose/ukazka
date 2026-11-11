import type { Note, UserAction } from '../../shared';
import { h } from '../shell/dom.util';
import { SIZES } from '../shell/metrics.constant';
import type { Box, OverlayContext } from '../shell/overlay-context.types';
import type { AnchorIndex } from './anchor-index.service';
import { anchorSummary } from './anchor-summary.util';
import { createComposer } from './composer.view';
import { createMessageView } from './message.view';
import { availableActions, type UserActionType } from './note-actions.util';
import type { NotesStore } from './notes.store';
import { NOTES_STRINGS } from './notes.strings.constant';
import { PANEL_WIDTH } from './notes.styles';
import { describeError } from './notes-error.util';
import { createStatusBadge } from './status-badge.view';
import { createWindowHeader } from './window-header.view';
import type { FloatingWindow, WindowHost } from './window-host.controller';

const WIDTH = SIZES.windowWidth;

/** Actions that ask for text first; the others go straight to the server. */
type ComposedAction = Extract<UserActionType, 'reply' | 'reopen' | 'edit'>;
const COMPOSED: readonly UserActionType[] = ['reply', 'reopen', 'edit'];
/** Actions after which the conversation has nothing more to do here. */
const FINISHING: readonly UserActionType[] = ['accept', 'dismiss'];

export interface ThreadController {
  open(id: number): void;
  /** The id of the note whose conversation is open, if any. */
  openId(): number | null;
  destroy(): void;
}

function actionLabel(type: UserActionType, note: Note): string {
  if (type === 'reopen') {
    return note.status === 'review'
      ? NOTES_STRINGS.actions.reopen
      : NOTES_STRINGS.actions.reopenFromHistory;
  }
  return NOTES_STRINGS.actions[type];
}

const COMPOSER_TEXT: Record<
  ComposedAction,
  { field: string; placeholder: string; submit: string }
> = {
  reply: {
    field: NOTES_STRINGS.replyField,
    placeholder: NOTES_STRINGS.replyPlaceholder,
    submit: NOTES_STRINGS.send,
  },
  reopen: {
    field: NOTES_STRINGS.reopenField,
    placeholder: NOTES_STRINGS.reopenPlaceholder,
    submit: NOTES_STRINGS.send,
  },
  edit: {
    field: NOTES_STRINGS.editField,
    placeholder: NOTES_STRINGS.commentPlaceholder,
    submit: NOTES_STRINGS.save,
  },
};

/** The conversation of one note: messages, and the actions its status allows. */
export function setupThreadWindow(
  ctx: OverlayContext,
  notes: NotesStore,
  anchors: AnchorIndex,
  host: WindowHost,
): ThreadController {
  const { transport } = ctx;
  let shown: { id: number; win: FloatingWindow } | null = null;

  const find = (id: number) => notes.store.get().notes.find((note) => note.id === id);

  function open(id: number): void {
    const first = find(id);
    if (!first) return;
    if (shown?.id === id && host.current() === shown.win) return;

    const list = h('ul', { class: 'thread', 'aria-label': NOTES_STRINGS.messages });
    const body = h('div', { class: 'win-body' }, [list]);
    const status = h('div', { class: 'win-status' });
    const actions = h('div', { class: 'win-actions' });
    const problem = h('p', { class: 'cmp-msg', role: 'alert', hidden: '' });
    const header = h('div', {});
    let composer: ReturnType<typeof createComposer> | null = null;
    let composed: ComposedAction | null = null;
    let busy = false;
    let renderedThread = '';
    let renderedActions = '';

    const isOnThisPage = (note: Note) => note.page.path === notes.store.get().path;
    const elementOf = (note: Note) => (isOnThisPage(note) ? anchors.find(note) : null);

    const anchorRect = (): Box => {
      const note = find(id);
      const element = note ? elementOf(note) : null;
      if (element?.isConnected) return element.getBoundingClientRect();
      // Nothing to point at: sit beside the panel, near the top.
      const panel = ctx.store.get().panel === 'notes' ? PANEL_WIDTH : 0;
      return { x: window.innerWidth - panel - WIDTH - 16, y: 56, width: 0, height: 0 };
    };

    function say(text: string | null): void {
      problem.hidden = text === null;
      problem.textContent = text ?? '';
    }

    async function perform(action: UserAction): Promise<void> {
      let updated: Note;
      try {
        updated = await transport.act(id, action);
      } catch (error) {
        notes.report(error);
        throw error;
      }
      notes.apply(updated);
      if (FINISHING.includes(action.type) && host.current() === win) win.close('done');
    }

    function leaveComposer(restore: boolean): void {
      const was = composed;
      composer?.destroy();
      composer = null;
      composed = null;
      renderedActions = '';
      const note = find(id);
      if (note) renderActions(note);
      if (restore && was) actions.querySelector<HTMLElement>(`[data-action=${was}]`)?.focus();
    }

    function startComposer(type: ComposedAction, note: Note): void {
      composed = type;
      const text = COMPOSER_TEXT[type];
      const initial = type === 'edit' ? (note.thread[0]?.text ?? '') : undefined;
      composer = createComposer({
        fieldLabel: text.field,
        placeholder: text.placeholder,
        submitLabel: text.submit,
        ...(initial === undefined ? {} : { initialText: initial }),
        allowImages: type !== 'edit' && transport.capabilities.attachments,
        onCancel: () => leaveComposer(true),
        onSubmit: async ({ text: value, attachments }) => {
          await perform(
            type === 'edit'
              ? { type: 'edit', text: value }
              : { type, text: value, ...(attachments.length > 0 ? { attachments } : {}) },
          );
          if (composed === type) leaveComposer(false);
        },
      });
      actions.replaceChildren(composer.element);
      renderedActions = `composer:${type}`;
      composer.focus();
      win.invalidate();
    }

    async function runDirect(type: UserActionType): Promise<void> {
      if (busy) return;
      busy = true;
      say(null);
      for (const button of actions.querySelectorAll('button')) button.disabled = true;
      try {
        await perform({ type } as UserAction);
      } catch (error) {
        say(describeError(error));
      } finally {
        busy = false;
        for (const button of actions.querySelectorAll('button')) button.disabled = false;
      }
    }

    function renderActions(note: Note): void {
      const types = availableActions(note.status);
      // A composer stays while its action is still allowed; anything else rebuilds the buttons.
      if (composed && types.includes(composed)) return;
      if (composed) {
        composer?.destroy();
        composer = null;
        composed = null;
      }
      const key = `${note.status}`;
      if (renderedActions === key) return;
      renderedActions = key;
      actions.replaceChildren(
        ...types.map((type, index) => {
          const button = h('button', { class: 'act', type: 'button', 'data-action': type }, [
            actionLabel(type, note),
          ]);
          if (index === 0 && type !== 'dismiss') button.dataset.primary = '';
          button.addEventListener('click', () => {
            if (COMPOSED.includes(type)) startComposer(type as ComposedAction, note);
            else void runDirect(type);
          });
          return button;
        }),
      );
      win.invalidate();
    }

    function render(note: Note): void {
      const missing = isOnThisPage(note) && !anchors.find(note);
      status.replaceChildren(createStatusBadge(note.status));
      if (missing) {
        status.append(h('span', { class: 'win-missing' }, [NOTES_STRINGS.elementNotFoundNotice]));
      }
      const signature = `${note.updatedAt}|${note.thread.length}`;
      if (signature !== renderedThread) {
        renderedThread = signature;
        list.replaceChildren(
          ...note.thread.map((message) => createMessageView(message, transport)),
        );
        body.scrollTop = body.scrollHeight;
        win.invalidate();
      }
      renderActions(note);
    }

    const win = host.open({
      label: NOTES_STRINGS.threadDialog(id),
      width: WIDTH,
      anchorRect,
      content: [header, status, body, problem, actions],
      onClose() {
        composer?.destroy();
        stopStore();
        stopAnchors();
        if (shown?.win === win) shown = null;
      },
    });
    shown = { id, win };

    header.replaceWith(
      createWindowHeader({
        title: `#${id}`,
        summary: anchorSummary(first.anchor),
        onClose: () => win.close('dismiss'),
      }),
    );

    const stopStore = notes.store.subscribe(() => {
      const note = find(id);
      if (!note) win.close('gone');
      else render(note);
    });
    const stopAnchors = anchors.subscribe(() => {
      const note = find(id);
      if (note) render(note);
    });
    render(first);
    (actions.querySelector('button') ?? win.element).focus();
  }

  return {
    open,
    openId: () => (shown && host.current() === shown.win ? shown.id : null),
    destroy() {
      if (shown && host.current() === shown.win) shown.win.close('gone');
    },
  };
}
