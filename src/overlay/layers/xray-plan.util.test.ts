import { describe, expect, it } from 'vitest';
import { LABEL_HEIGHT } from './layers.constant';
import type { XrayBoxCommand, XrayLabelCommand, XrayPlanItem } from './xray.types';
import { planXray } from './xray-plan.util';

const viewport = { width: 1000, height: 800 };

function item(over: Partial<XrayPlanItem> = {}): XrayPlanItem {
  return {
    depth: 0,
    parent: -1,
    clipParent: -1,
    label: null,
    x: 10,
    y: 10,
    width: 100,
    height: 50,
    ...over,
  };
}

const boxes = (items: XrayPlanItem[], highlight = -1) =>
  planXray(items, { viewport, highlight }).filter((c): c is XrayBoxCommand => c.kind === 'box');
const labels = (items: XrayPlanItem[]) =>
  planXray(items, { viewport, highlight: -1 }).filter(
    (c): c is XrayLabelCommand => c.kind === 'label',
  );

describe('which boxes are drawn', () => {
  it('draws visible items in document order with their depth', () => {
    const out = boxes([item(), item({ depth: 1, parent: 0, x: 20 })]);
    expect(out.map((b) => [b.x, b.depth])).toEqual([
      [10, 0],
      [20, 1],
    ]);
  });

  it('drops zero-size and fully off-screen items', () => {
    const out = boxes([
      item({ width: 0 }),
      item({ height: 0 }),
      item({ x: -200, width: 100 }),
      item({ y: 900 }),
      item({ x: 1000 }),
      item({ x: -50, width: 100 }),
    ]);
    expect(out).toHaveLength(1);
    expect(out[0]?.x).toBe(-50);
  });

  it('clips an item to the ancestor whose overflow hides it', () => {
    const items = [
      item({ x: 0, y: 0, width: 200, height: 100 }),
      item({ depth: 1, parent: 0, clipParent: 0, x: 150, y: 50, width: 200, height: 200 }),
      item({ depth: 1, parent: 0, clipParent: 0, x: 300, y: 0, width: 50, height: 50 }),
    ];
    const out = boxes(items);
    expect(out).toHaveLength(2);
    expect(out[1]).toMatchObject({ x: 150, y: 50, width: 50, height: 50 });
  });

  it('keeps the clip of a clipping ancestor of a clipping ancestor', () => {
    const items = [
      item({ x: 0, y: 0, width: 100, height: 100 }),
      item({ depth: 1, parent: 0, clipParent: 0, x: 50, y: 0, width: 300, height: 100 }),
      item({ depth: 2, parent: 1, clipParent: 1, x: 80, y: 0, width: 300, height: 100 }),
    ];
    expect(boxes(items)[2]).toMatchObject({ x: 80, width: 20 });
  });
});

describe('hover emphasis', () => {
  const tree = [
    item(),
    item({ depth: 1, parent: 0 }),
    item({ depth: 2, parent: 1 }),
    item({ depth: 1, parent: 0, x: 400 }),
  ];

  it('marks the hovered item and its ancestors and draws them last', () => {
    const out = boxes(tree, 2);
    expect(out.map((b) => b.emphasis)).toEqual([0, 1, 1, 2]);
    expect(out.map((b) => b.depth)).toEqual([1, 0, 1, 2]);
  });

  it('draws everything plain when nothing is hovered', () => {
    expect(boxes(tree).every((b) => b.emphasis === 0)).toBe(true);
  });
});

describe('dense pages', () => {
  const tiny = (count: number) =>
    Array.from({ length: count }, (_, i) => item({ x: 10 + (i % 90), width: 4, height: 4 }));

  it('keeps tiny elements up to the limit', () => {
    expect(boxes(tiny(4000))).toHaveLength(4000);
  });

  it('skips elements smaller than 8px in both directions past the limit', () => {
    const items = [...tiny(4000), item({ width: 4, height: 300 }), item({ width: 8, height: 8 })];
    const out = boxes(items);
    expect(out).toHaveLength(2);
  });

  it('never skips the hovered chain', () => {
    const items = [...tiny(4000), item({ width: 4, height: 4 })];
    const out = boxes(items, 4000);
    expect(out.at(-1)?.emphasis).toBe(2);
  });
});

describe('labels', () => {
  it('labels blocks from 120x28 only', () => {
    const out = labels([
      item({ width: 120, height: 28, label: 'Card' }),
      item({ x: 300, width: 119, height: 28, label: 'Small' }),
      item({ x: 500, width: 120, height: 27, label: 'Low' }),
    ]);
    expect(out.map((l) => l.text)).toEqual(['Card']);
  });

  it('puts the label in the top-left corner of the block', () => {
    const [label] = labels([item({ x: 40, y: 60, width: 300, height: 100, label: 'div.card' })]);
    expect(label).toMatchObject({ x: 41, y: 61, height: LABEL_HEIGHT });
  });

  it('does not overlap labels; the outer block wins', () => {
    const out = labels([
      item({ width: 300, height: 100, label: 'main' }),
      item({ depth: 1, parent: 0, width: 200, height: 50, label: 'div.inner' }),
      item({ depth: 1, parent: 0, y: 70, width: 200, height: 30, label: 'p.text' }),
    ]);
    expect(out.map((l) => l.text)).toEqual(['main', 'p.text']);
  });

  it('truncates a long label to the width of the block', () => {
    const [label] = labels([
      item({ width: 120, height: 40, label: 'averyveryverylongcomponentname' }),
    ]);
    expect(label?.text.endsWith('…')).toBe(true);
    expect((label?.x ?? 0) + (label?.width ?? 0)).toBeLessThanOrEqual(10 + 120);
  });

  it('keeps the label of a tall block that starts above the screen inside the screen', () => {
    const [label] = labels([item({ x: 0, y: -400, width: 500, height: 1000, label: 'section' })]);
    expect(label?.y).toBe(1);
  });

  it('skips a label when the visible part cannot hold it', () => {
    const out = labels([item({ x: 0, y: -90, width: 500, height: 100, label: 'section' })]);
    expect(out).toEqual([]);
  });

  it('puts labels after the boxes', () => {
    const out = planXray([item({ width: 300, height: 100, label: 'main' })], {
      viewport,
      highlight: -1,
    });
    expect(out.map((c) => c.kind)).toEqual(['box', 'label']);
  });
});
