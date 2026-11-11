import { h } from '../shell/dom.util';
import { LABEL_FONT_SIZE, LABEL_PADDING, XRAY_ALPHA } from './layers.constant';
import type { Emphasis, XrayBoxCommand, XrayCommand } from './xray.types';

export interface XrayColors {
  accent: string;
  background: string;
  text: string;
  mono: string;
}

export interface XrayView {
  /** Sets the canvas bitmap size for the viewport and pixel density; clears it when they change. */
  resize(width: number, height: number, density: number): void;
  draw(commands: readonly XrayCommand[]): void;
  destroy(): void;
}

const STROKE_ALPHA: Record<Emphasis, number> = {
  0: XRAY_ALPHA.stroke,
  1: XRAY_ALPHA.strokeChain,
  2: XRAY_ALPHA.strokeTarget,
};

/**
 * One full-screen canvas. Fills are drawn one by one because they must pile up where boxes are
 * nested; outlines are batched into one path per brightness.
 */
export function createXrayView(layer: HTMLElement, colors: XrayColors): XrayView {
  const canvas = h('canvas', { class: 'xray' });
  canvas.setAttribute('aria-hidden', 'true');
  layer.append(canvas);
  const context = canvas.getContext('2d');
  let density = 1;
  let width = 0;
  let height = 0;

  function strokeBoxes(boxes: readonly XrayBoxCommand[], emphasis: Emphasis): void {
    if (!context) return;
    const group = boxes.filter((box) => box.emphasis === emphasis);
    if (group.length === 0) return;
    context.globalAlpha = STROKE_ALPHA[emphasis];
    context.beginPath();
    for (const box of group) {
      // Snap to device pixels so a 1px outline is one crisp line.
      const left = Math.round(box.x * density) / density + 0.5;
      const top = Math.round(box.y * density) / density + 0.5;
      const right = Math.round((box.x + box.width) * density) / density - 0.5;
      const bottom = Math.round((box.y + box.height) * density) / density - 0.5;
      context.rect(left, top, Math.max(0, right - left), Math.max(0, bottom - top));
    }
    context.stroke();
  }

  return {
    resize(nextWidth, nextHeight, nextDensity) {
      if (nextWidth === width && nextHeight === height && nextDensity === density) return;
      width = nextWidth;
      height = nextHeight;
      density = nextDensity;
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
    },
    draw(commands) {
      if (!context) return;
      context.setTransform(density, 0, 0, density, 0, 0);
      context.clearRect(0, 0, width, height);
      const boxes = commands.filter((c): c is XrayBoxCommand => c.kind === 'box');

      context.fillStyle = colors.accent;
      context.strokeStyle = colors.accent;
      context.lineWidth = 1;
      for (const box of boxes) {
        context.globalAlpha = box.emphasis === 2 ? XRAY_ALPHA.fillTarget : XRAY_ALPHA.fill;
        context.fillRect(box.x, box.y, box.width, box.height);
      }
      strokeBoxes(boxes, 0);
      strokeBoxes(boxes, 1);
      strokeBoxes(boxes, 2);

      context.font = `${LABEL_FONT_SIZE}px ${colors.mono}`;
      context.textBaseline = 'middle';
      for (const label of commands) {
        if (label.kind !== 'label') continue;
        context.globalAlpha = XRAY_ALPHA.label;
        context.fillStyle = colors.background;
        context.fillRect(label.x, label.y, label.width, label.height);
        context.globalAlpha = 1;
        context.fillStyle = colors.text;
        context.fillText(label.text, label.x + LABEL_PADDING, label.y + label.height / 2);
      }
      context.globalAlpha = 1;
    },
    destroy() {
      canvas.remove();
    },
  };
}
