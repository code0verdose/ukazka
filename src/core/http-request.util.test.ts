import type { IncomingMessage } from 'node:http';
import { PassThrough } from 'node:stream';
import { describe, expect, it } from 'vitest';
import {
  isLocalHostHeader,
  parseLocalHost,
  RequestLimitError,
  readBody,
} from './http-request.util';

function fakeRequest(): PassThrough & { headers: Record<string, string> } {
  return Object.assign(new PassThrough(), { headers: {} });
}

describe('readBody', () => {
  it('reads a body that arrives in time', async () => {
    const req = fakeRequest();
    const reading = readBody(req as unknown as IncomingMessage, 1000, 500);
    req.write('{"a":');
    req.end('1}');

    expect((await reading).toString()).toBe('{"a":1}');
  });

  it('gives up with a 408 error when the client stops sending', async () => {
    const req = fakeRequest();
    const reading = readBody(req as unknown as IncomingMessage, 1000, 30);
    req.write('{"a":');

    const error = await reading.catch((e: unknown) => e);

    expect(error).toBeInstanceOf(RequestLimitError);
    expect(error).toMatchObject({ status: 408, code: 'bad_request' });
  });

  it('does not let a slow trickle keep the read alive: the limit covers the whole body', async () => {
    const req = fakeRequest();
    const reading = readBody(req as unknown as IncomingMessage, 1000, 60);
    const drip = setInterval(() => req.write('x'), 10);

    const error = await reading.catch((e: unknown) => e);
    clearInterval(drip);

    expect(error).toMatchObject({ status: 408 });
  });

  it('still refuses an oversized body first', async () => {
    const req = fakeRequest();
    const reading = readBody(req as unknown as IncomingMessage, 4, 500);
    req.write('too long for the limit');

    await expect(reading).rejects.toMatchObject({ code: 'too_large' });
  });
});

describe('isLocalHostHeader', () => {
  it.each([
    'localhost',
    'localhost:80',
    'LOCALHOST:5173',
    '127.0.0.1:4747',
    '[::1]:5173',
    '[::1]',
    'app.localhost:3000',
  ])('accepts %s', (value) => {
    expect(isLocalHostHeader(value)).toBe(true);
  });

  it.each([
    undefined,
    '',
    'localhost:80@evil.com',
    'localhost:80/evil.com',
    'localhost:80 evil.com',
    'localhost:',
    'localhost:abc',
    'localhost:99999',
    'localhost:1:2',
    'localhost@evil.com',
    'user@localhost',
    'localhost.evil.com',
    '[::1]x',
    '[::1]:80@evil.com',
    '[::1',
    'localhost\n',
    ' localhost',
    'localhost, evil.com',
  ])('refuses %j', (value) => {
    expect(isLocalHostHeader(value)).toBe(false);
  });
});

describe('parseLocalHost', () => {
  it('splits a checked header into name and port', () => {
    expect(parseLocalHost('LocalHost:5173')).toEqual({ hostname: 'localhost', port: '5173' });
    expect(parseLocalHost('[::1]')).toEqual({ hostname: '[::1]', port: undefined });
  });

  it('gives null for anything else', () => {
    expect(parseLocalHost('localhost:80@evil.com')).toBeNull();
  });
});
