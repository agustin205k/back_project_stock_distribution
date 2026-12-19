import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { currentMonth, monthRange } from './month.util';

describe('mes en hora de Argentina', () => {
  it('la noche del último día todavía es el mismo mes', () => {
    assert.equal(currentMonth(new Date('2027-01-01T02:59:00Z')), '2026-12');
    assert.equal(currentMonth(new Date('2027-01-01T03:00:00Z')), '2027-01');
  });

  it('diciembre termina el 1 de enero', () => {
    const { from, to } = monthRange('2026-12');
    assert.equal(from.toISOString(), '2026-12-01T03:00:00.000Z');
    assert.equal(to.toISOString(), '2027-01-01T03:00:00.000Z');
  });
});
