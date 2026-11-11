import { describe, expect, it } from 'vitest';
import { validCreateInput } from '../core/note-input.fixture';
import { applyAction, createNote, type Note } from '../shared';
import { formatNote, formatSummary, pluralSteps } from './note-format.util';

const AT = '2026-11-11T09:03:00.000Z';
const abs = (file: string) => `/abs/.ukazka/attachments/${file}`;

function baseNote(): Note {
  const input = validCreateInput({ text: 'Отступ сверху великоват' });
  input.anchor = {
    selector: 'main > section.plans > div:nth-of-type(2)',
    path: ['main', 'section.plans', 'div'],
    tag: 'div',
    classes: ['card', 'card--featured'],
    text: 'Pro — 990 ₽ в месяц',
    source: { file: 'src/plan-card.tsx', line: 42, column: 7 },
    components: ['PlanCard', 'PlanList', 'PricingPage'],
    rect: { x: 0, y: 0, width: 320.4, height: 411.6 },
    styles: { display: 'flex', padding: '32px 24px' },
  };
  return createNote(4, input, { at: AT });
}

const lines = (text: string) => text.split('\n');

describe('formatNote', () => {
  it('prints every labelled field in the documented form', () => {
    const text = formatNote(baseNote(), abs);

    expect(lines(text)[0]).toBe('#4 [open] /pricing');
    expect(text).toMatch(/^ {2}замечание: +Отступ сверху великоват$/m);
    expect(text).toMatch(/^ {2}код: +src\/plan-card\.tsx:42:7$/m);
    expect(text).toMatch(/^ {2}компоненты: +PlanCard < PlanList < PricingPage$/m);
    expect(text).toMatch(/^ {2}селектор: +main > section\.plans > div:nth-of-type\(2\)$/m);
    expect(text).toMatch(
      /^ {2}элемент: +<div class="card card--featured"> 320×412, текст «Pro — 990 ₽ в месяц»$/m,
    );
    expect(text).toMatch(/^ {2}стили: +display:flex; padding:32px 24px$/m);
    expect(text).toMatch(/^ {2}экран: +1440×900 @2x$/m);
    expect(text).toMatch(/^ {2}переписка:$/m);
  });

  it('prints the nearest code only when the element has no code of its own', () => {
    const withOwn = baseNote();
    withOwn.anchor.sourceNearest = { file: 'src/page.tsx', line: 18, column: 5, distance: 3 };
    const withoutOwn = baseNote();
    delete withoutOwn.anchor.source;
    withoutOwn.anchor.sourceNearest = { file: 'src/page.tsx', line: 18, column: 5, distance: 3 };

    expect(formatNote(withOwn, abs)).not.toContain('ближайший код:');
    expect(formatNote(withoutOwn, abs)).toMatch(
      /^ {2}ближайший код: src\/page\.tsx:18:5 \(3 шага вверх\)$/m,
    );
    expect(formatNote(withoutOwn, abs)).not.toMatch(/^ {2}код:/m);
  });

  it('leaves out empty fields', () => {
    const note = baseNote();
    delete note.anchor.source;
    delete note.anchor.components;
    delete note.anchor.styles;
    delete note.anchor.text;
    delete note.anchor.classes;

    const text = formatNote(note, abs);

    for (const label of ['код:', 'ближайший код:', 'компоненты:', 'стили:', 'вложения:']) {
      expect(text).not.toContain(label);
    }
    expect(text).toMatch(/элемент: +<div> 320×412$/m);
  });

  it('lists attachments of every message as absolute paths', () => {
    const note = baseNote();
    const first = note.thread[0];
    if (first) first.attachments = [{ file: '4-1.png', mime: 'image/png', bytes: 1 }];
    const reopened = applyAction(
      { ...note, status: 'review' },
      { type: 'reopen', text: 'нет, не так' },
      { at: AT, attachments: [{ file: '4-2.jpg', mime: 'image/jpeg', bytes: 1 }] },
    );

    const text = formatNote(reopened, abs);

    expect(text).toContain(abs('4-1.png'));
    expect(text).toContain(abs('4-2.jpg'));
    expect(text).toMatch(/^ {2}вложения: +\/abs/m);
  });

  it('shows the thread with authors, kinds and changed files', () => {
    const resolved = applyAction(
      baseNote(),
      { type: 'resolve', text: 'Убрал отступ', files: ['a.tsx', 'b.css'] },
      { at: AT, agent: 'claude' },
    );

    const text = formatNote(resolved, abs);

    expect(text).toMatch(/^ {4}\[user \d\d:\d\d\] Отступ сверху великоват$/m);
    expect(text).toMatch(/^ {4}\[claude resolution \d\d:\d\d\] Убрал отступ$/m);
    expect(text).toMatch(/^ {6}файлы: a\.tsx, b\.css$/m);
  });

  it('indents continuation lines of multi-line text', () => {
    const note = baseNote();
    const first = note.thread[0];
    if (first) first.text = 'строка один\nстрока два';

    const text = formatNote(note, abs);

    expect(text).toMatch(/^ {2}замечание: +строка один\n {17}строка два$/m);
  });

  it('marks messages without text by their kind', () => {
    const note = applyAction({ ...baseNote(), status: 'review' }, { type: 'accept' }, { at: AT });

    expect(formatNote(note, abs)).toMatch(/\[user accept \d\d:\d\d\] \(принято\)/);
  });
});

describe('pluralSteps', () => {
  it.each([
    [1, '1 шаг'],
    [2, '2 шага'],
    [5, '5 шагов'],
    [11, '11 шагов'],
    [21, '21 шаг'],
    [24, '24 шага'],
  ])('%i', (count, expected) => {
    expect(pluralSteps(count)).toBe(expected);
  });
});

describe('formatSummary', () => {
  it('counts statuses that occur, in lifecycle order', () => {
    const a = baseNote();
    const b = { ...baseNote(), id: 5, status: 'review' as const };
    const c = { ...baseNote(), id: 6, status: 'open' as const };

    expect(formatSummary([a, b, c])).toBe('open 2, review 1');
  });

  it('is empty for no notes', () => {
    expect(formatSummary([])).toBe('');
  });
});
