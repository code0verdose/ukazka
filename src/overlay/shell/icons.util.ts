import { SIZES } from './metrics.constant';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** 16px grid. Each icon is a list of path data strings. */
const ICON_PATHS = {
  cursor: ['M3.5 2.5 12.5 6 8.2 7.6 6.6 12z'],
  xray: [
    'M2 5V3a1 1 0 0 1 1-1h2',
    'M11 2h2a1 1 0 0 1 1 1v2',
    'M14 11v2a1 1 0 0 1-1 1h-2',
    'M5 14H3a1 1 0 0 1-1-1v-2',
    'M6 6h4v4H6z',
  ],
  layers: ['M8 2 14 5.2 8 8.4 2 5.2z', 'M2 8.2l6 3.2 6-3.2', 'M2 11l6 3.2 6-3.2'],
  note: ['M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z'],
  pause: ['M5.5 3v10', 'M10.5 3v10'],
  play: ['M5 3l8 5-8 5z'],
  close: ['M3.5 3.5l9 9', 'M12.5 3.5l-9 9'],
  copy: ['M5.5 5.5h7v7.5h-7z', 'M3.5 10.5V2.5h7'],
  check: ['M3 8.5l3.2 3L13 4.5'],
  grip: ['M6 4h.01', 'M10 4h.01', 'M6 8h.01', 'M10 8h.01', 'M6 12h.01', 'M10 12h.01'],
} as const;

export type IconName = keyof typeof ICON_PATHS;

export interface IconOptions {
  /** Rendered size, px. */
  size?: number;
  stroke?: number;
}

/** The icon at the size of the text it sits next to. */
const INLINE: Required<IconOptions> = {
  size: SIZES.inlineIcon,
  stroke: SIZES.inlineIconStroke,
};

/** The icon of a toolbar button. */
export const TOOL_ICON: Required<IconOptions> = {
  size: SIZES.toolIcon,
  stroke: SIZES.toolIconStroke,
};

/** The icon of a close button of a panel or a window. */
export const CLOSE_ICON: Required<IconOptions> = {
  size: SIZES.closeIcon,
  stroke: SIZES.inlineIconStroke,
};

export function createIcon(name: IconName, options: IconOptions = {}): SVGSVGElement {
  const { size, stroke } = { ...INLINE, ...options };
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', String(stroke));
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  for (const d of ICON_PATHS[name]) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    // The stroke width is in screen px, whatever the size of the icon.
    path.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.append(path);
  }
  return svg;
}
