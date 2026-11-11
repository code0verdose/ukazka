import type { OverlayContext } from '../shell/overlay-context.types';
import { createAnchorIndex } from './anchor-index.service';
import { setupCommentWindow } from './comment-window.controller';
import { createNoteNavigation } from './note-navigation.controller';
import { createNotesStore } from './notes.store';
import { NOTES_CSS } from './notes.styles';
import { mountNotesPanel } from './notes-panel.view';
import { badgeOf } from './notes-selectors.util';
import { setupPins } from './pins.controller';
import { setupThreadWindow } from './thread-window.controller';
import { createWindowHost } from './window-host.controller';

/** Comment window, pins, conversation window and notes panel. */
export function setupNotes(ctx: OverlayContext): void {
  ctx.addStyles(NOTES_CSS);

  const notes = createNotesStore(ctx.transport, ctx.store);
  const anchors = createAnchorIndex(ctx.store);
  const host = createWindowHost(ctx);
  const stopComment = setupCommentWindow(ctx, notes, host);
  const thread = setupThreadWindow(ctx, notes, anchors, host);
  const stopPins = setupPins(ctx, notes, anchors, thread.open);
  const navigation = createNoteNavigation(ctx, notes, anchors, thread);
  const stopPanel = mountNotesPanel(ctx, notes, anchors, navigation.openNote);

  const syncBadge = () => {
    const { notes: all, path } = notes.store.get();
    const badge = badgeOf(all, path);
    ctx.setBadge(badge.count, badge.review);
  };
  const stopBadge = notes.store.subscribe(syncBadge);

  // Leaving the mode takes every window with it.
  const stopMode = ctx.store.subscribe((state, prev) => {
    if (state.mode === 'off' && prev.mode !== 'off') host.current()?.close('gone');
  });

  ctx.onDestroy(() => {
    stopMode();
    stopBadge();
    stopPanel();
    navigation.destroy();
    stopPins();
    thread.destroy();
    stopComment();
    host.destroy();
    anchors.destroy();
    notes.destroy();
  });
}
