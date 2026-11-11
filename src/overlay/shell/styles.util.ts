/** Adds CSS to a shadow root, as a constructed stylesheet when supported (works under strict CSP). */
export function appendStyles(root: ShadowRoot, css: string): void {
  try {
    if ('adoptedStyleSheets' in root && typeof CSSStyleSheet === 'function') {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
      return;
    }
  } catch {
    // Fall through to a <style> element.
  }
  const style = document.createElement('style');
  style.textContent = css;
  root.append(style);
}

export function viewportSize(): { width: number; height: number } {
  const html = document.documentElement;
  return {
    width: html.clientWidth || window.innerWidth,
    height: html.clientHeight || window.innerHeight,
  };
}
