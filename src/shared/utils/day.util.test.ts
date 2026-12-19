import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dayRange } from './day.util';

describe('dayRange', () => {
  it('a la noche todavía es el mismo día en Argentina', () => {
    assert.equal(dayRange(new Date('2026-12-19T02:59:59Z')).day, '2026-12-18');
    assert.equal(dayRange(new Date('2026-12-19T03:00:00Z')).day, '2026-12-19');
  });

  it('va de medianoche a medianoche, hora de Argentina', () => {
    const { from, to } = dayRange(new Date('2026-12-18T15:00:00Z'));
    assert.equal(from.toISOString(), '2026-12-18T03:00:00.000Z');
    assert.equal(to.toISOString(), '2026-12-19T03:00:00.000Z');
  });
});
