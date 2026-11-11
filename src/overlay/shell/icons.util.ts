import { SIZES } from './metrics.constant';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * 16px grid. Each icon is a list of path data strings. The drawings are centered in the field: the
 * center of their bounds sits on (8, 8), except the pointer arrow, whose center of mass does.
 */
export const ICON_PATHS = {
  cursor: ['M4.4 4.15 13.4 7.65 9.1 9.25 7.5 13.65z'],
  xray: [
    'M2 5V3a1 1 0 0 1 1-1h2',
    'M11 2h2a1 1 0 0 1 1 1v2',
    'M14 11v2a1 1 0 0 1-1 1h-2',
    'M5 14H3a1 1 0 0 1-1-1v-2',
    'M6 6h4v4H6z',
  ],
  layers: ['M8 2 14 5.2 8 8.4 2 5.2z', 'M2 8.2l6 3.2 6-3.2', 'M2 11l6 3.2 6-3.2'],
  note: ['M2.5 3.25h11v7h-6l-3 2.5v-2.5h-2z'],
  pause: ['M5.5 3v10', 'M10.5 3v10'],
  play: ['M4 3l8 5-8 5z'],
  close: ['M3.5 3.5l9 9', 'M12.5 3.5l-9 9'],
  copy: ['M5.5 5.75h7v7.5h-7z', 'M3.5 10.75V2.75h7'],
  check: ['M3 8.5l3.2 3L13 4.5'],
  grip: ['M6 4h.01', 'M10 4h.01', 'M6 8h.01', 'M10 8h.01', 'M6 12h.01', 'M10 12h.01'],
} as const;

export type IconName = keyof typeof ICON_PATHS;

export const ICON_NAMES = Object.keys(ICON_PATHS) as IconName[];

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
  // A block box: an inline svg would sit on the text baseline and be pushed off the center.
  svg.style.display = 'block';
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
