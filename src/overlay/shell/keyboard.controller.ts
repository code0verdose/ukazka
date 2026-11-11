import { isTextEntry, matchesHotkey, parseHotkey } from './hotkey.util';
import type { ContextBundle } from './overlay-context.service';

function consume(event: KeyboardEvent): void {
  event.preventDefault();
  event.stopImmediatePropagation();
}

/** True when the nearest ancestor of the event target that declares `data-own-keys` lists the key. */
function isOwnKey(event: KeyboardEvent): boolean {
  for (const node of event.composedPath()) {
    if (!(node instanceof Element)) continue;
    const own = node.getAttribute('data-own-keys');
    if (own !== null) return own.split(/\s+/).includes(event.code);
  }
  return false;
}

/**
 * One keydown listener for the whole overlay: the toggle hotkey, Esc handlers and the key
 * bindings modules registered. Keys are matched by `event.code`, so the layout does not matter.
 */
export function attachKeyboard({ ctx, runEscape }: ContextBundle): void {
  const toggle = parseHotkey(ctx.config.hotkey);

  function onKeyDown(event: KeyboardEvent): void {
    if (toggle && matchesHotkey(event, toggle)) {
      consume(event);
      ctx.store.set({ mode: ctx.store.get().mode === 'off' ? 'inspect' : 'off' });
      return;
    }

    const state = ctx.store.get();
    if (state.mode === 'off' || event.isComposing) return;
    if (isTextEntry(event.composedPath()[0] ?? null)) return;

    if (event.code === 'Escape' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (runEscape()) consume(event);
      return;
    }

    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (isOwnKey(event)) return;
    for (const binding of ctx.keys.list()) {
      if (binding.code !== event.code || (binding.when && !binding.when(state))) continue;
      if (binding.run(event) !== false) {
        consume(event);
        return;
      }
    }
  }

  window.addEventListener('keydown', onKeyDown, true);
  ctx.onDestroy(() => window.removeEventListener('keydown', onKeyDown, true));
}
