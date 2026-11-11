import { buildAnchor } from '../anchor';
import { SIZES } from '../shell/metrics.constant';
import type { OverlayContext } from '../shell/overlay-context.types';
import { anchorSummary } from './anchor-summary.util';
import { createComposer } from './composer.view';
import type { NotesStore } from './notes.store';
import { NOTES_STRINGS } from './notes.strings.constant';
import { createWindowHeader } from './window-header.view';
import type { WindowHost } from './window-host.controller';

const WIDTH = SIZES.windowWidth;

/** Opens the comment window on `pick` and turns what is typed into a note. */
export function setupCommentWindow(
  ctx: OverlayContext,
  notes: NotesStore,
  host: WindowHost,
): () => void {
  const { transport, store } = ctx;
  let open: { element: Element } | null = null;

  function show(element: Element): void {
    const firstAnchor = buildAnchor(element);
    const entry = { element };
    open = entry;

    const composer = createComposer({
      fieldLabel: NOTES_STRINGS.commentField,
      placeholder: NOTES_STRINGS.commentPlaceholder,
      submitLabel: NOTES_STRINGS.send,
      allowImages: transport.capabilities.attachments,
      onCancel: () => win.close('dismiss'),
      onSubmit: async ({ text, attachments }) => {
        // A fresh anchor: the page may have moved on while the developer was typing.
        const anchor = element.isConnected ? buildAnchor(element) : firstAnchor;
        let note: Awaited<ReturnType<typeof transport.create>>;
        try {
          note = await transport.create({
            text,
            page: {
              url: location.href,
              path: location.pathname,
              ...(document.title ? { title: document.title } : {}),
            },
            viewport: {
              width: window.innerWidth,
              height: window.innerHeight,
              dpr: window.devicePixelRatio || 1,
            },
            anchor,
            ...(attachments.length > 0 ? { attachments } : {}),
          });
        } catch (error) {
          notes.report(error);
          throw error;
        }
        notes.apply(note);
        if (host.current() === win) win.close('done');
      },
    });

    const win = host.open({
      label: NOTES_STRINGS.commentDialog,
      width: WIDTH,
      anchorRect: () => element.getBoundingClientRect(),
      content: [
        createWindowHeader({
          summary: anchorSummary(firstAnchor),
          onClose: () => win.close('dismiss'),
        }),
        composer.element,
      ],
      onClose(reason) {
        composer.destroy();
        if (open === entry) open = null;
        // Cancelling or finishing lets go of the element; being replaced by another pick does not.
        if (reason === 'dismiss' || reason === 'done') {
          if (store.get().selected === element) store.set({ selected: null });
        }
      },
    });
    composer.focus();
  }

  const stopPick = ctx.events.on('pick', ({ element }) => show(element));

  // The selection was cleared or moved elsewhere: the window has nothing left to point at.
  const stopStore = store.subscribe((state) => {
    if (open && state.selected !== open.element) host.current()?.close('gone');
  });

  return () => {
    stopPick();
    stopStore();
  };
}
