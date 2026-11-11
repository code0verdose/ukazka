import type { Box } from '../shell/overlay-context.types';
import {
  LABEL_CHAR_WIDTH,
  LABEL_HEIGHT,
  LABEL_MIN_CHARS,
  LABEL_MIN_HEIGHT,
  LABEL_MIN_WIDTH,
  LABEL_PADDING,
  XRAY_DENSE_COUNT,
  XRAY_TINY_SIZE,
} from './layers.constant';
import type {
  Emphasis,
  XrayBoxCommand,
  XrayCommand,
  XrayLabelCommand,
  XrayPlanItem,
  XrayPlanOptions,
} from './xray.types';

function intersect(a: Box, b: Box): Box {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const right = Math.min(a.x + a.width, b.x + b.width);
  const bottom = Math.min(a.y + a.height, b.y + b.height);
  return { x, y, width: Math.max(0, right - x), height: Math.max(0, bottom - y) };
}

function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

function placeLabel(
  text: string,
  visible: Box,
  viewport: Box,
  placed: Box[],
): { box: Box; text: string } | null {
  const x = Math.max(visible.x, 0) + 1;
  const y = Math.max(visible.y, 0) + 1;
  const right = Math.min(visible.x + visible.width, viewport.width);
  const bottom = Math.min(visible.y + visible.height, viewport.height);
  if (y + LABEL_HEIGHT > bottom) return null;
  const chars = Math.floor((right - x - 2 * LABEL_PADDING) / LABEL_CHAR_WIDTH);
  if (chars < LABEL_MIN_CHARS) return null;
  const shown = text.length > chars ? `${text.slice(0, chars - 1)}…` : text;
  const width = shown.length * LABEL_CHAR_WIDTH + 2 * LABEL_PADDING;
  const box = { x, y, width, height: LABEL_HEIGHT };
  if (placed.some((other) => overlaps(box, other))) return null;
  return { box, text: shown };
}

/**
 * Turns measured elements into drawing commands: the boxes (parents before children, so the faint
 * fills pile up with nesting depth), the hovered chain on top of them, then the labels. Pure.
 */
export function planXray(
  items: readonly XrayPlanItem[],
  { viewport, highlight }: XrayPlanOptions,
): XrayCommand[] {
  const screen: Box = { x: 0, y: 0, width: viewport.width, height: viewport.height };
  const dense = items.length > XRAY_DENSE_COUNT;

  // The area an element's overflow leaves visible to its descendants, memoised per clipping element.
  const clipBoxes = new Map<number, Box>();
  function clipOf(owner: number): Box {
    const known = clipBoxes.get(owner);
    if (known) return known;
    const own = items[owner] as XrayPlanItem;
    const rect = { x: own.x, y: own.y, width: own.width, height: own.height };
    const box = own.clipParent >= 0 ? intersect(rect, clipOf(own.clipParent)) : rect;
    clipBoxes.set(owner, box);
    return box;
  }

  const chain = new Set<number>();
  for (let i = highlight; i >= 0 && i < items.length && !chain.has(i); ) {
    chain.add(i);
    const parent = (items[i] as XrayPlanItem).parent;
    i = parent < i ? parent : -1;
  }

  const plain: XrayBoxCommand[] = [];
  const emphasised: XrayBoxCommand[] = [];
  const labelled: Array<{ text: string; visible: Box }> = [];

  items.forEach((item, index) => {
    const inChain = chain.has(index);
    if (dense && !inChain && item.width < XRAY_TINY_SIZE && item.height < XRAY_TINY_SIZE) return;
    let visible: Box = { x: item.x, y: item.y, width: item.width, height: item.height };
    if (item.clipParent >= 0) visible = intersect(visible, clipOf(item.clipParent));
    if (visible.width <= 0 || visible.height <= 0 || !overlaps(visible, screen)) return;

    const emphasis: Emphasis = index === highlight ? 2 : inChain ? 1 : 0;
    const command: XrayBoxCommand = { kind: 'box', ...visible, depth: item.depth, emphasis };
    (emphasis === 0 ? plain : emphasised).push(command);
    if (item.label && visible.width >= LABEL_MIN_WIDTH && visible.height >= LABEL_MIN_HEIGHT) {
      labelled.push({ text: item.label, visible });
    }
  });

  const placed: Box[] = [];
  const labels: XrayLabelCommand[] = [];
  for (const { text, visible } of labelled) {
    const spot = placeLabel(text, visible, screen, placed);
    if (!spot) continue;
    placed.push(spot.box);
    labels.push({ kind: 'label', ...spot.box, text: spot.text });
  }

  return [...plain, ...emphasised, ...labels];
}
