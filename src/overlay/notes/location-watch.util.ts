/** How often the address is compared where the Navigation API is missing. */
export const LOCATION_POLL_MS = 400;

/** The slice of the Navigation API this module uses. */
interface NavigationLike {
  addEventListener(type: 'currententrychange', listener: () => void): void;
  removeEventListener(type: 'currententrychange', listener: () => void): void;
}

function pageNavigation(): NavigationLike | null {
  const candidate = (window as unknown as { navigation?: Partial<NavigationLike> }).navigation;
  return candidate &&
    typeof candidate.addEventListener === 'function' &&
    typeof candidate.removeEventListener === 'function'
    ? (candidate as NavigationLike)
    : null;
}

/**
 * Calls `onChange` when the page address changes without a reload (history API, back and forward,
 * hash). Nothing of the page is replaced: the Navigation API (`currententrychange`) is used when
 * the browser has it, plus `popstate` and `hashchange`; otherwise `location.href` is compared on a
 * timer. Everything is released by the returned function.
 */
export function watchLocation(onChange: () => void): () => void {
  window.addEventListener('popstate', onChange);
  window.addEventListener('hashchange', onChange);

  const navigation = pageNavigation();
  let timer: ReturnType<typeof setInterval> | undefined;
  if (navigation) {
    navigation.addEventListener('currententrychange', onChange);
  } else {
    let last = location.href;
    timer = setInterval(() => {
      if (location.href === last) return;
      last = location.href;
      onChange();
    }, LOCATION_POLL_MS);
  }

  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener('hashchange', onChange);
    navigation?.removeEventListener('currententrychange', onChange);
    clearInterval(timer);
  };
}
