import type { CreateNoteInput, Note, NoteEvent, UserAction } from '../../shared';
import { NotesTransportError, toApiErrorCode } from './notes-transport.errors';
import type { NotesTransport } from './notes-transport.types';

type Listener = (event: NoteEvent) => void;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function isNoteEvent(value: unknown): value is NoteEvent {
  if (!isRecord(value)) return false;
  if (value.type === 'upsert') return isRecord(value.note);
  return value.type === 'remove' && typeof value.id === 'number';
}

function failure(status: number, body: unknown): NotesTransportError {
  const error = isRecord(body) ? body.error : undefined;
  if (isRecord(error) && typeof error.message === 'string') {
    return new NotesTransportError(toApiErrorCode(error.code), error.message, status);
  }
  return new NotesTransportError('internal', `Request failed with status ${status}`, status);
}

/** Sends a request and returns the parsed JSON body; any failure becomes a NotesTransportError. */
async function request(url: string, init: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new NotesTransportError('network', `Cannot reach the ukazka server: ${reason}`);
  }
  const body = parseJson(await response.text());
  if (!response.ok) throw failure(response.status, body);
  if (body === undefined) {
    throw new NotesTransportError(
      'internal',
      'The ukazka server sent an unreadable answer',
      response.status,
    );
  }
  return body;
}

function unexpected(): NotesTransportError {
  return new NotesTransportError('internal', 'The ukazka server sent an unexpected answer');
}

/**
 * Transport for the embedded mode: talks to the handler at `base` (origin + API_PREFIX).
 * Live updates share one EventSource, which is open only while someone is subscribed.
 */
export function createHttpTransport(base: string): NotesTransport {
  const root = base.replace(/\/+$/, '');
  const listeners = new Set<{ notify: Listener }>();
  let stream: EventSource | null = null;

  const post = (path: string, payload: unknown) =>
    request(`${root}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(payload),
    });

  const deliver = (event: NoteEvent): void => {
    for (const entry of [...listeners]) {
      try {
        entry.notify(event);
      } catch (error) {
        // One broken listener must not starve the others; surface it without swallowing.
        queueMicrotask(() => {
          throw error;
        });
      }
    }
  };

  const open = (): void => {
    if (stream || typeof EventSource === 'undefined') return;
    stream = new EventSource(`${root}/api/events`);
    stream.addEventListener('note', (message) => {
      const event = parseJson((message as MessageEvent<string>).data);
      if (isNoteEvent(event)) deliver(event);
    });
  };

  const close = (): void => {
    stream?.close();
    stream = null;
  };

  return {
    kind: 'http',
    capabilities: { live: true, attachments: true, screenshot: false },

    async list() {
      const body = await request(`${root}/api/notes`, { headers: { accept: 'application/json' } });
      if (!isRecord(body) || !Array.isArray(body.notes)) throw unexpected();
      return body.notes as Note[];
    },

    async create(input: CreateNoteInput) {
      const body = await post('/api/notes', input);
      if (!isRecord(body) || !isRecord(body.note)) throw unexpected();
      return body.note as unknown as Note;
    },

    async act(id: number, action: UserAction) {
      const body = await post(`/api/notes/${id}/actions`, action);
      if (!isRecord(body) || !isRecord(body.note)) throw unexpected();
      return body.note as unknown as Note;
    },

    subscribe(listener: Listener) {
      const entry = { notify: listener };
      listeners.add(entry);
      open();
      return () => {
        if (!listeners.delete(entry)) return;
        if (listeners.size === 0) close();
      };
    },

    attachmentUrl(file: string) {
      return `${root}/api/attachments/${encodeURIComponent(file)}`;
    },
  };
}
