import type { OverlayContext } from '../shell/overlay-context.types';
import { setupCommentWindow } from './comment-window.controller';
import { createNotesStore } from './notes.store';
import { NOTES_CSS } from './notes.styles';
import { badgeOf } from './notes-selectors.util';
import { createWindowHost } from './window-host.controller';

/** Comment window, pins, conversation window and notes panel. */
export function setupNotes(ctx: OverlayContext): void {
  ctx.addStyles(NOTES_CSS);

  const notes = createNotesStore(ctx.transport);
  const host = createWindowHost(ctx);
  const stopComment = setupCommentWindow(ctx, notes, host);

  const syncBadge = () => {
    const { notes: all, path } = notes.store.get();
    const badge = badgeOf(all, path);
    ctx.setBadge(badge.count, badge.review);
  };
  const stopBadge = notes.store.subscribe(syncBadge);

  ctx.onDestroy(() => {
    stopBadge();
    stopComment();
    host.destroy();
    notes.destroy();
  });
}
