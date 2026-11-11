import { h } from '../shell/dom.util';
import type { Box, Size } from '../shell/overlay-context.types';
import { type BoxMetrics, expandBox, insetBox } from './box-metrics.util';

export interface ChipContent {
  /** `tag.class` */
  label: string;
  component: string | null;
  /** "320 × 48" */
  size: string;
}

export interface HoverFrame {
  rect: Box;
  metrics: BoxMetrics;
  parent: Box | null;
  chip: ChipContent;
}

export interface HighlightFrame {
  hover: HoverFrame | null;
  selected: Box | null;
  /** The target changed: glide to the new place. Otherwise geometry is applied at once. */
  animate: boolean;
  /**
   * Where the chip goes, given its size; null hides it (the element is wholly outside the free
   * area). Called after the chip text is up to date.
   */
  placeChip(size: Size): { x: number; y: number } | null;
}

export interface HighlightView {
  render(frame: HighlightFrame): void;
}

interface Sides {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

const HIDDEN = 'none';

function isZero(s: Sides): boolean {
  return s.top === 0 && s.right === 0 && s.bottom === 0 && s.left === 0;
}

function sidesCss(s: Sides): string {
  return `${s.top}px ${s.right}px ${s.bottom}px ${s.left}px`;
}

/** A positioned block: placed with `transform`, sized with width and height, optional border widths. */
class Block {
  private signature = '';

  constructor(
    readonly element: HTMLElement,
    private readonly sized = true,
  ) {}

  static signatureOf(box: Box | null, borders = ''): string {
    return box ? `${box.x}|${box.y}|${box.width}|${box.height}|${borders}` : HIDDEN;
  }

  differs(box: Box | null, borders = ''): boolean {
    return this.signature !== Block.signatureOf(box, borders);
  }

  write(box: Box | null, borders = ''): void {
    const next = Block.signatureOf(box, borders);
    if (next === this.signature) return;
    this.signature = next;
    const { style } = this.element;
    if (!box) {
      this.element.hidden = true;
      return;
    }
    this.element.hidden = false;
    style.transform = `translate(${box.x}px, ${box.y}px)`;
    if (this.sized) {
      style.width = `${box.width}px`;
      style.height = `${box.height}px`;
    }
    if (borders) style.borderWidth = borders;
  }
}

/**
 * Draws the hover highlight (parent outline, margin hatching, frame, padding fill, chip) and the
 * solid frame of the selected element. Writes only values that changed.
 */
export function createHighlightView(container: HTMLElement): HighlightView {
  const part = (name: string, classes: string): HTMLElement =>
    h('div', { class: `hl-part ${classes}`, 'data-part': name, hidden: '' });

  const parent = new Block(part('parent', 'hl-parent hl-animated'));
  const margin = new Block(part('margin', 'hl-margin hl-animated'));
  const box = new Block(part('hover', 'hl-box hl-animated'));
  const padding = new Block(part('padding', 'hl-padding hl-animated'));
  const selected = new Block(part('selected', 'hl-selected'));

  const chipLabel = h('span', { class: 'uk-mono' });
  const chipComponent = h('span', { class: 'hl-comp', hidden: '' });
  const chipSize = h('span', { class: 'uk-mono uk-dim' });
  const chip = new Block(
    h('div', { class: 'hl-chip uk-chip', 'data-part': 'chip', hidden: '' }, [
      chipLabel,
      chipComponent,
      chipSize,
    ]),
    false,
  );

  const root = h('div', { class: 'hl', 'data-anim': 'off' }, [
    parent.element,
    margin.element,
    box.element,
    padding.element,
    selected.element,
    chip.element,
  ]);
  container.append(root);

  let anim = 'off';
  let texts = ['', '', ''];
  let measured: Size = { width: 0, height: 0 };

  function syncChipText(next: string[]): boolean {
    if (next.every((text, i) => text === texts[i])) return false;
    texts = next;
    chipLabel.textContent = next[0] ?? '';
    chipComponent.textContent = next[1] ?? '';
    chipComponent.hidden = !next[1];
    chipSize.textContent = next[2] ?? '';
    return true;
  }

  return {
    render({ hover, selected: selectedBox, animate, placeChip }) {
      let chipAt: { x: number; y: number } | null = null;
      if (hover) {
        // The one deliberate read after a write: the chip size is needed to place it, and it only
        // changes together with its text (a new target or a resized one), never while scrolling.
        const textChanged = syncChipText([
          hover.chip.label,
          hover.chip.component ?? '',
          hover.chip.size,
        ]);
        if (chip.element.hidden) chip.element.hidden = false;
        if (textChanged || measured.width === 0) {
          measured = { width: chip.element.offsetWidth, height: chip.element.offsetHeight };
        }
        chipAt = placeChip(measured);
        // The unhide above is only for measuring; a chip that goes nowhere stays hidden.
        if (!chipAt) chip.element.hidden = true;
      }

      const marginBox =
        hover && !isZero(hover.metrics.margin) ? expandBox(hover.rect, hover.metrics.margin) : null;
      const paddingBox =
        hover && !isZero(hover.metrics.padding) ? insetBox(hover.rect, hover.metrics.border) : null;
      const marginBorders = hover ? sidesCss(hover.metrics.margin) : '';
      const paddingBorders = hover ? sidesCss(hover.metrics.padding) : '';
      const chipBox = chipAt ? { x: chipAt.x, y: chipAt.y, width: 0, height: 0 } : null;

      const changed =
        parent.differs(hover?.parent ?? null) ||
        margin.differs(marginBox, marginBorders) ||
        box.differs(hover?.rect ?? null) ||
        padding.differs(paddingBox, paddingBorders) ||
        chip.differs(chipBox);

      if (changed) {
        // A change of target may glide; any other movement must stay glued to the content.
        const next = animate ? 'on' : 'off';
        if (next !== anim) {
          root.setAttribute('data-anim', next);
          anim = next;
        }
        parent.write(hover?.parent ?? null);
        margin.write(marginBox, marginBorders);
        box.write(hover?.rect ?? null);
        padding.write(paddingBox, paddingBorders);
        chip.write(chipBox);
      }

      // The selected frame never glides.
      selected.write(selectedBox);
    },
  };
}
