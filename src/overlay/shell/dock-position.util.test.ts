import { describe, expect, it } from 'vitest';
import { nearestCorner, parseCorner, readCorner, writeCorner } from './dock-position.util';

const viewport = { width: 1000, height: 800 };

describe('nearestCorner', () => {
  it('maps a point to the closest corner', () => {
    expect(nearestCorner({ x: 100, y: 100 }, viewport)).toBe('tl');
    expect(nearestCorner({ x: 900, y: 100 }, viewport)).toBe('tr');
    expect(nearestCorner({ x: 100, y: 700 }, viewport)).toBe('bl');
    expect(nearestCorner({ x: 900, y: 700 }, viewport)).toBe('br');
  });

  it('breaks ties toward the bottom right, the resting corner', () => {
    expect(nearestCorner({ x: 500, y: 400 }, viewport)).toBe('br');
  });
});

describe('parseCorner', () => {
  it('accepts only the four corners', () => {
    expect(parseCorner('tl')).toBe('tl');
    expect(parseCorner('xx')).toBeNull();
    expect(parseCorner(null)).toBeNull();
    expect(parseCorner(5)).toBeNull();
  });
});

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => {
      data.delete(key);
    },
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

describe('readCorner / writeCorner', () => {
  it('round-trips through storage', () => {
    const storage = memoryStorage();
    writeCorner('tl', () => storage);
    expect(readCorner(() => storage)).toBe('tl');
  });

  it('defaults to the bottom right when nothing valid is stored', () => {
    expect(readCorner(() => memoryStorage())).toBe('br');
    expect(readCorner(() => memoryStorage({ 'ukazka:dock-corner': 'junk' }))).toBe('br');
  });

  it('survives storage that throws', () => {
    const broken = () => {
      throw new Error('blocked');
    };
    expect(readCorner(broken)).toBe('br');
    expect(() => writeCorner('tr', broken)).not.toThrow();
  });
});
