import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseAllowedOrigins } from './cors.util';

describe('CORS: orígenes permitidos', () => {
  it('acepta varias URLs separadas por coma y quita la barra final', () => {
    assert.deepEqual(parseAllowedOrigins('https://azahares.vercel.app/, http://localhost:5173'), [
      'https://azahares.vercel.app',
      'http://localhost:5173',
    ]);
  });

  it('usa localhost si no está configurado', () => {
    assert.deepEqual(parseAllowedOrigins(undefined), ['http://localhost:5173']);
    assert.deepEqual(parseAllowedOrigins(' , '), ['http://localhost:5173']);
  });
});
