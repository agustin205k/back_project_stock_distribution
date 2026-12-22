import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { NextFunction, Request, Response } from 'express';
import { TooManyRequestsError } from '../shared/errors/app.error';
import { rateLimit, type HitCounter } from './rateLimit.middleware';

const MINUTE = 60_000;

/** Contador en memoria, igual al de la base. */
function memoryCounter() {
  const hits = new Map<string, number>();
  const counter: HitCounter = async (key, windowStart) => {
    const id = `${key}:${windowStart}`;
    hits.set(id, (hits.get(id) ?? 0) + 1);
    return hits.get(id) as number;
  };
  return counter;
}

async function send(middleware: ReturnType<typeof rateLimit>, ip: string) {
  const headers: Record<string, string> = {};
  const res = { setHeader: (name: string, value: string) => (headers[name] = value) } as unknown as Response;
  let result: unknown = 'sin llamar';
  await middleware({ ip } as Request, res, ((error?: unknown) => (result = error)) as NextFunction);
  return { error: result, headers };
}

describe('rateLimit', () => {
  const options = { name: 'login', limit: 3, windowMs: 15 * MINUTE, message: 'Esperá un rato' };

  it('deja pasar hasta el límite y después responde 429 con Retry-After', async () => {
    let time = 0;
    const limiter = rateLimit(options, memoryCounter(), () => time);
    for (let i = 0; i < 3; i++) assert.equal((await send(limiter, '1.1.1.1')).error, undefined);

    time = 5 * MINUTE;
    const blocked = await send(limiter, '1.1.1.1');
    assert.ok(blocked.error instanceof TooManyRequestsError);
    assert.equal((blocked.error as TooManyRequestsError).statusCode, 429);
    assert.equal(blocked.headers['Retry-After'], String(10 * 60));
  });

  it('cuenta cada IP por separado', async () => {
    const limiter = rateLimit(options, memoryCounter(), () => 0);
    for (let i = 0; i < 4; i++) await send(limiter, '1.1.1.1');
    assert.equal((await send(limiter, '2.2.2.2')).error, undefined);
  });

  it('vuelve a dejar pasar en la ventana siguiente', async () => {
    let time = 0;
    const limiter = rateLimit(options, memoryCounter(), () => time);
    for (let i = 0; i < 4; i++) await send(limiter, '1.1.1.1');
    time = 15 * MINUTE;
    assert.equal((await send(limiter, '1.1.1.1')).error, undefined);
  });

  it('si no puede contar, deja pasar', async () => {
    const failing: HitCounter = async () => {
      throw new Error('sin base');
    };
    const original = console.error;
    console.error = () => {};
    try {
      assert.equal((await send(rateLimit(options, failing), '1.1.1.1')).error, undefined);
    } finally {
      console.error = original;
    }
  });
});
