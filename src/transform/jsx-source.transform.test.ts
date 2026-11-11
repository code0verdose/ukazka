import { describe, expect, it } from 'vitest';
import { SOURCE_ATTR } from '../shared';
import { addJsxSource } from './jsx-source.transform';

const FILE = 'src/app/page.tsx';

function marked(code: string, file = FILE): string[] {
  const result = addJsxSource(code, { file });
  if (!result) return [];
  return [...result.code.matchAll(new RegExp(`<([\\w:.-]+) ${SOURCE_ATTR}="([^"]*)"`, 'g'))].map(
    (m) => `${m[1]} ${m[2]}`,
  );
}

describe('addJsxSource: which elements are marked', () => {
  const preMarked = `const a = <div ${SOURCE_ATTR}="x:1:1"><b /></div>;`;
  const cases: Array<{ name: string; code: string; expected: string[] }> = [
    { name: 'host element', code: 'const a = <div>x</div>;', expected: [`div ${FILE}:1:11`] },
    {
      name: 'self-closing host element',
      code: 'const a = <img src="x" />;',
      expected: [`img ${FILE}:1:11`],
    },
    {
      name: 'custom element with a dash',
      code: 'const a = <my-widget />;',
      expected: [`my-widget ${FILE}:1:11`],
    },
    {
      name: 'nested elements, outer first',
      code: 'const a = <ul><li>x</li></ul>;',
      expected: [`ul ${FILE}:1:11`, `li ${FILE}:1:15`],
    },
    { name: 'component', code: 'const a = <Card>x</Card>;', expected: [] },
    { name: 'member expression', code: 'const a = <motion.div />;', expected: [] },
    { name: 'namespaced name', code: 'const a = <svg:rect />;', expected: [] },
    { name: 'fragment', code: 'const a = <>x</>;', expected: [] },
    {
      name: 'fragment keeps its host children',
      code: 'const a = <><p>x</p></>;',
      expected: [`p ${FILE}:1:13`],
    },
    { name: 'html', code: 'const a = <html />;', expected: [] },
    { name: 'head', code: 'const a = <head />;', expected: [] },
    { name: 'body', code: 'const a = <body />;', expected: [] },
    { name: 'title', code: 'const a = <title>x</title>;', expected: [] },
    { name: 'meta', code: 'const a = <meta />;', expected: [] },
    { name: 'link', code: 'const a = <link />;', expected: [] },
    { name: 'script', code: 'const a = <script />;', expected: [] },
    { name: 'style', code: 'const a = <style />;', expected: [] },
    { name: 'noscript', code: 'const a = <noscript />;', expected: [] },
    {
      name: 'svg itself, not its descendants',
      code: 'const a = <svg><g><path d="" /></g></svg>;',
      expected: [`svg ${FILE}:1:11`],
    },
    {
      name: 'svg descendants inside expressions',
      code: 'const a = <svg>{[1].map(() => <circle />)}</svg>;',
      expected: [`svg ${FILE}:1:11`],
    },
    {
      name: 'element after svg is marked again',
      code: 'const a = <div><svg><g /></svg><span /></div>;',
      expected: [`div ${FILE}:1:11`, `svg ${FILE}:1:16`, `span ${FILE}:1:32`],
    },
    {
      name: 'element that already has the attribute, children still marked',
      code: preMarked,
      expected: [`b ${FILE}:1:${`const a = <div ${SOURCE_ATTR}="x:1:1">`.length + 1}`],
    },
    {
      name: 'element in a map callback',
      code: 'const a = items.map((i) => <li key={i}>{i}</li>);',
      expected: [`li ${FILE}:1:28`],
    },
  ];

  it.each(cases)('$name', ({ code, expected }) => {
    // The pre-marked element keeps its own value, so the helper reports it with "x:1:1".
    const actual = marked(code).filter((entry) => !entry.endsWith('x:1:1'));
    expect(actual).toEqual(expected);
  });

  it('does not add a second attribute to a marked element', () => {
    const result = addJsxSource(preMarked, { file: FILE });
    expect(result?.code.match(new RegExp(SOURCE_ATTR, 'g'))).toHaveLength(2);
  });
});

describe('addJsxSource: position', () => {
  it('uses 1-based line and column of the opening "<"', () => {
    const code = [
      'export function A() {',
      '  return (',
      '    <section>',
      '      <p>hi</p>',
      '    </section>',
      '  );',
      '}',
    ].join('\n');
    expect(marked(code)).toEqual([`section ${FILE}:3:5`, `p ${FILE}:4:7`]);
  });

  it('counts a tab as one column', () => {
    expect(marked('const a = (\n\t<div />\n);')).toEqual([`div ${FILE}:2:2`]);
  });

  it('inserts the attribute right after the tag name', () => {
    const result = addJsxSource('const a = <div className="x" id="y">t</div>;', { file: 'a.tsx' });
    expect(result?.code).toBe(
      `const a = <div ${SOURCE_ATTR}="a.tsx:1:11" className="x" id="y">t</div>;`,
    );
  });

  it('escapes the file name for an attribute value', () => {
    const result = addJsxSource('const a = <div />;', { file: 'a&b"c<d>.tsx' });
    expect(result?.code).toContain(`${SOURCE_ATTR}="a&amp;b&quot;c&lt;d&gt;.tsx:1:11"`);
  });
});

describe('addJsxSource: tricky syntax', () => {
  it('handles a generic arrow function in TSX', () => {
    const code = 'const id = <T,>(x: T) => x;\nconst a = <div>{id(1)}</div>;';
    expect(marked(code)).toEqual([`div ${FILE}:2:11`]);
  });

  it('does not confuse a comparison with an element', () => {
    const code = 'const lt = a < b;\nconst c = a < b && <p>x</p>;';
    expect(marked(code)).toEqual([`p ${FILE}:2:20`]);
  });

  it('ignores "<div>" inside a string and a template literal', () => {
    const code = 'const s = "<div>";\nconst t = `<span>x</span>`;\nconst a = <i />;';
    expect(marked(code)).toEqual([`i ${FILE}:3:11`]);
  });

  it('handles TSX with types and satisfies', () => {
    const code = [
      'interface Props { title: string }',
      'const cfg = { a: 1 } satisfies Record<string, number>;',
      'export function Hero({ title }: Props): JSX.Element {',
      '  const ref = useRef<HTMLDivElement>(null);',
      '  return <header ref={ref}>{title as string}</header>;',
      '}',
    ].join('\n');
    expect(marked(code)).toEqual([`header ${FILE}:5:10`]);
  });

  it('handles attribute expressions that contain elements', () => {
    const code = 'const a = <Tabs icon={<b />} title={<i>x</i>} />;';
    expect(marked(code)).toEqual([`b ${FILE}:1:23`, `i ${FILE}:1:37`]);
  });

  it('skips a host element that has type arguments', () => {
    expect(addJsxSource('const a = <div<string> />;', { file: FILE })).toBeNull();
  });
});

describe('addJsxSource: nothing to do', () => {
  it('returns null when the code has no "<"', () => {
    expect(addJsxSource('export const a = 1;', { file: FILE })).toBeNull();
  });

  it('returns null when no element qualifies', () => {
    expect(addJsxSource('const a = <Card />;', { file: FILE })).toBeNull();
  });

  it('returns null for a syntax error', () => {
    expect(addJsxSource('const a = <div><span></div>;', { file: FILE })).toBeNull();
    expect(addJsxSource('const = <div />;', { file: FILE })).toBeNull();
  });

  it('returns null for an unterminated file', () => {
    expect(addJsxSource('const a = <div', { file: FILE })).toBeNull();
  });
});

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Decodes a source map "mappings" string into [genCol, srcIndex, srcLine, srcCol] per line. */
function decode(mappings: string): number[][][] {
  let srcIndex = 0;
  let srcLine = 0;
  let srcCol = 0;
  return mappings.split(';').map((line) => {
    let genCol = 0;
    return line
      .split(',')
      .filter(Boolean)
      .map((segment) => {
        const values: number[] = [];
        let shift = 0;
        let value = 0;
        for (const ch of segment) {
          const digit = BASE64.indexOf(ch);
          value += (digit & 31) << shift;
          if (digit & 32) {
            shift += 5;
          } else {
            values.push(value & 1 ? -(value >> 1) : value >> 1);
            shift = 0;
            value = 0;
          }
        }
        genCol += values[0] ?? 0;
        srcIndex += values[1] ?? 0;
        srcLine += values[2] ?? 0;
        srcCol += values[3] ?? 0;
        return [genCol, srcIndex, srcLine, srcCol];
      });
  });
}

describe('addJsxSource: source map', () => {
  const code = ['const a = (', '  <div className="x">', '    <p>text</p>', '  </div>', ');'].join(
    '\n',
  );
  const result = addJsxSource(code, { file: 'src/a.tsx' });

  it('names the source and carries its content', () => {
    expect(result?.map.sources).toEqual(['src/a.tsx']);
    expect(result?.map.sourcesContent).toEqual([code]);
    expect(result?.map.version).toBe(3);
  });

  it('keeps every generated line mapped to the same original line', () => {
    const lines = decode(result?.map.mappings ?? '');
    expect(lines.length).toBeGreaterThanOrEqual(5);
    lines.forEach((segments, index) => {
      for (const segment of segments) expect(segment[2]).toBe(index);
    });
  });

  it('maps the code after the insertion back to its original column', () => {
    const generated = (result?.code ?? '').split('\n')[1] ?? '';
    const original = code.split('\n')[1] ?? '';
    const segments = decode(result?.map.mappings ?? '')[1] ?? [];
    const genCol = generated.indexOf('className');
    const srcCol = original.indexOf('className');
    expect(segments.some((s) => s[0] === genCol && s[3] === srcCol)).toBe(true);
  });
});
