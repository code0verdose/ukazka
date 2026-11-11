import { describe, expect, it, vi } from 'vitest';
import { createEventBus } from './event-bus.util';

interface Events {
  ping: { n: number };
  other: string;
}

describe('createEventBus', () => {
  it('delivers payloads to subscribers of that type only', () => {
    const bus = createEventBus<Events>();
    const ping = vi.fn();
    const other = vi.fn();
    bus.on('ping', ping);
    bus.on('other', other);
    bus.emit('ping', { n: 1 });
    expect(ping).toHaveBeenCalledWith({ n: 1 });
    expect(other).not.toHaveBeenCalled();
  });

  it('stops delivering after unsubscribe', () => {
    const bus = createEventBus<Events>();
    const handler = vi.fn();
    const off = bus.on('other', handler);
    off();
    bus.emit('other', 'x');
    expect(handler).not.toHaveBeenCalled();
  });

  it('keeps delivering when one handler throws', () => {
    const bus = createEventBus<Events>();
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const second = vi.fn();
    bus.on('other', () => {
      throw new Error('boom');
    });
    bus.on('other', second);
    bus.emit('other', 'x');
    expect(second).toHaveBeenCalledWith('x');
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });

  it('emitting a type nobody listens to is a no-op', () => {
    const bus = createEventBus<Events>();
    expect(() => bus.emit('ping', { n: 2 })).not.toThrow();
  });
});
