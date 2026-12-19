import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { StopStatus } from '../../../shared/enums/stopStatus.enum';
import { summarizeStops } from './report.helpers';

describe('summarizeStops', () => {
  it('separa hechas y pendientes, sin contar las omitidas', () => {
    assert.deepEqual(
      summarizeStops([
        { status: StopStatus.VISITADO, count: 5 },
        { status: StopStatus.PENDIENTE, count: 3 },
        { status: StopStatus.VOLVER_MAS_TARDE, count: 1 },
        { status: StopStatus.OMITIDO, count: 4 },
      ]),
      { total: 9, done: 5, pending: 3, revisit: 1, notBought: 0 },
    );
  });

  it('sin paradas queda todo en cero', () => {
    assert.equal(summarizeStops([]).total, 0);
  });
});
