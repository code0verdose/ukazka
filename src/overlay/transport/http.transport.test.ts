// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CreateNoteInput, Note, NoteEvent } from '../../shared';
import { createHttpTransport } from './http.transport';
import { NotesTransportError } from './notes-transport.errors';

const BASE = 'http://localhost:5173/__ukazka';

function note(id: number): Note {
  return {
    id,
    status: 'open',
    page: { url: 'http://localhost:5173/', path: '/' },
    viewport: { width: 1, height: 1, dpr: 1 },
    anchor: { selector: 'p', path: ['p'], tag: 'p', rect: { x: 0, y: 0, width: 1, height: 1 } },
    thread: [{ author: 'user', kind: 'comment', text: 'fix', at: '2026-01-01T00:00:00.000Z' }],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

class FakeEventSource {
  static instances: FakeEventSource[] = [];
  readonly listeners = new Map<string, Array<(event: MessageEvent) => void>>();
  closed = false;
  constructor(readonly url: string) {
    FakeEventSource.instances.push(this);
  }
  addEventListener(type: string, listener: (event: MessageEvent) => void): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }
  close(): void {
    this.closed = true;
  }
  emit(type: string, data: string): void {
    for (const listener of this.listeners.get(type) ?? []) {
      listener({ data } as MessageEvent);
    }
  }
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  FakeEventSource.instances = [];
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('EventSource', FakeEventSource);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('metadata', () => {
  it('declares an http transport with live updates and attachments', () => {
    const transport = createHttpTransport(BASE);
    expect(transport.kind).toBe('http');
    expect(transport.capabilities).toEqual({ live: true, attachments: true, screenshot: false });
  });

  it('builds attachment urls and tolerates a trailing slash in the base', () => {
    const transport = createHttpTransport(`${BASE}/`);
    expect(transport.attachmentUrl('3-0.png')).toBe(`${BASE}/api/attachments/3-0.png`);
    expect(transport.attachmentUrl('a b.png')).toBe(`${BASE}/api/attachments/a%20b.png`);
  });
});

describe('list', () => {
  it('returns the notes of the response', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ notes: [note(1), note(2)] }));
    const notes = await createHttpTransport(BASE).list();
    expect(notes.map((n) => n.id)).toEqual([1, 2]);
    expect(fetchMock).toHaveBeenCalledWith(`${BASE}/api/notes`, expect.objectContaining({}));
  });

  it('rejects an unexpected response shape', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ nope: true }));
    await expect(createHttpTransport(BASE).list()).rejects.toMatchObject({ code: 'internal' });
  });
});

describe('create and act', () => {
  it('posts the input as JSON and returns the created note', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ note: note(7) }, 201));
    const input: CreateNoteInput = {
      text: 'fix',
      page: note(1).page,
      viewport: note(1).viewport,
      anchor: note(1).anchor,
    };
    const created = await createHttpTransport(BASE).create(input);
    expect(created.id).toBe(7);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE}/api/notes`);
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual(input);
  });

  it('posts a user action to the note', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ note: { ...note(4), status: 'done' } }));
    const result = await createHttpTransport(BASE).act(4, { type: 'accept' });
    expect(result.status).toBe('done');
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE}/api/notes/4/actions`);
    expect(JSON.parse(init.body as string)).toEqual({ type: 'accept' });
  });

  it('rejects when the response has no note', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));
    await expect(createHttpTransport(BASE).act(1, { type: 'accept' })).rejects.toBeInstanceOf(
      NotesTransportError,
    );
  });
});

describe('errors', () => {
  it('turns an API error body into an Error with code and message', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: { code: 'invalid_transition', message: 'Note #1 is "done"' } }, 409),
    );
    const failure = await createHttpTransport(BASE)
      .act(1, { type: 'dismiss' })
      .catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(Error);
    expect(failure).toBeInstanceOf(NotesTransportError);
    expect(failure).toMatchObject({
      code: 'invalid_transition',
      message: 'Note #1 is "done"',
      status: 409,
    });
  });

  it('describes a non-JSON failure by its status', async () => {
    fetchMock.mockResolvedValue(new Response('<html>oops</html>', { status: 502 }));
    await expect(createHttpTransport(BASE).list()).rejects.toMatchObject({
      code: 'internal',
      status: 502,
      message: expect.stringContaining('502'),
    });
  });

  it('describes an unknown error code as internal', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: { code: 'weird', message: 'm' } }, 400));
    await expect(createHttpTransport(BASE).list()).rejects.toMatchObject({
      code: 'internal',
      message: 'm',
    });
  });

  it('turns a network failure into a readable error', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(createHttpTransport(BASE).list()).rejects.toMatchObject({
      code: 'network',
      message: expect.stringContaining('Failed to fetch'),
    });
  });

  it('rejects a successful response that is not JSON', async () => {
    fetchMock.mockResolvedValue(new Response('not json', { status: 200 }));
    await expect(createHttpTransport(BASE).list()).rejects.toMatchObject({ code: 'internal' });
  });
});

describe('subscribe', () => {
  const upsert: NoteEvent = { type: 'upsert', note: note(1) };

  it('opens one event stream and delivers note events to every listener', () => {
    const transport = createHttpTransport(BASE);
    const first = vi.fn();
    const second = vi.fn();
    transport.subscribe(first);
    transport.subscribe(second);
    expect(FakeEventSource.instances).toHaveLength(1);
    expect(FakeEventSource.instances[0]?.url).toBe(`${BASE}/api/events`);
    FakeEventSource.instances[0]?.emit('note', JSON.stringify(upsert));
    expect(first).toHaveBeenCalledWith(upsert);
    expect(second).toHaveBeenCalledWith(upsert);
  });

  it('delivers remove events', () => {
    const listener = vi.fn();
    createHttpTransport(BASE).subscribe(listener);
    FakeEventSource.instances[0]?.emit('note', JSON.stringify({ type: 'remove', id: 3 }));
    expect(listener).toHaveBeenCalledWith({ type: 'remove', id: 3 });
  });

  it('ignores malformed events', () => {
    const listener = vi.fn();
    createHttpTransport(BASE).subscribe(listener);
    const source = FakeEventSource.instances[0];
    source?.emit('note', 'not json');
    source?.emit('note', JSON.stringify({ type: 'other' }));
    source?.emit('note', JSON.stringify(null));
    source?.emit('note', JSON.stringify({ type: 'remove', id: 'x' }));
    expect(listener).not.toHaveBeenCalled();
  });

  it('closes the connection only when the last subscriber leaves', () => {
    const transport = createHttpTransport(BASE);
    const stopFirst = transport.subscribe(vi.fn());
    const stopSecond = transport.subscribe(vi.fn());
    const source = FakeEventSource.instances[0];
    stopFirst();
    expect(source?.closed).toBe(false);
    stopSecond();
    expect(source?.closed).toBe(true);
  });

  it('is safe to unsubscribe twice and keeps others subscribed', () => {
    const transport = createHttpTransport(BASE);
    const kept = vi.fn();
    const stop = transport.subscribe(vi.fn());
    transport.subscribe(kept);
    stop();
    stop();
    FakeEventSource.instances[0]?.emit('note', JSON.stringify(upsert));
    expect(kept).toHaveBeenCalledTimes(1);
    expect(FakeEventSource.instances[0]?.closed).toBe(false);
  });

  it('opens a fresh connection after everyone left', () => {
    const transport = createHttpTransport(BASE);
    transport.subscribe(vi.fn())();
    transport.subscribe(vi.fn());
    expect(FakeEventSource.instances).toHaveLength(2);
    expect(FakeEventSource.instances[1]?.closed).toBe(false);
  });

  it('subscribing the same function twice counts as two subscriptions', () => {
    const transport = createHttpTransport(BASE);
    const listener = vi.fn();
    const stopFirst = transport.subscribe(listener);
    transport.subscribe(listener);
    stopFirst();
    FakeEventSource.instances[0]?.emit('note', JSON.stringify(upsert));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('rethrows a failing listener asynchronously and still serves the others', () => {
    const thunks: Array<() => void> = [];
    vi.stubGlobal('queueMicrotask', (thunk: () => void) => thunks.push(thunk));
    const transport = createHttpTransport(BASE);
    const boom = new Error('listener failed');
    const good = vi.fn();
    transport.subscribe(() => {
      throw boom;
    });
    transport.subscribe(good);
    FakeEventSource.instances[0]?.emit('note', JSON.stringify(upsert));
    expect(good).toHaveBeenCalledOnce();
    expect(thunks).toHaveLength(1);
    expect(() => thunks[0]?.()).toThrow(boom);
  });

  it('returns a no-op unsubscribe when EventSource is unavailable', () => {
    vi.stubGlobal('EventSource', undefined);
    const stop = createHttpTransport(BASE).subscribe(vi.fn());
    expect(() => stop()).not.toThrow();
  });
});
