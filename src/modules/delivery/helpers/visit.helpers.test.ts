import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { StopStatus } from '../../../shared/enums/stopStatus.enum';
import { buildStopStatusUpdate, COMPLETED_VISIT_STATUSES } from './visit.helpers';

const NOW = new Date('2026-12-16T15:30:00.000Z');

// Aplica una actualización a una parada como lo hace Mongo con $set: solo cambia los campos recibidos.
const apply = (stop: Record<string, unknown>, update: object) => ({ ...stop, ...update });

describe('visit outcome statuses', () => {
  it('exposes the three outcomes accepted by PATCH /deliveries/stops/:id/status', () => {
    const accepted = Object.values(StopStatus);
    for (const status of ['VISITADO', 'NO_COMPRO', 'VOLVER_MAS_TARDE']) {
      assert.ok(accepted.includes(status as StopStatus), `${status} should be a valid stop status`);
    }
    assert.ok(accepted.includes(StopStatus.OMITIDO), 'OMITIDO must keep working');
    assert.ok(!accepted.includes('INVENTADO' as StopStatus));
  });

  it('treats VISITADO and NO_COMPRO as completed visits, not VOLVER_MAS_TARDE', () => {
    assert.deepEqual([...COMPLETED_VISIT_STATUSES], [StopStatus.VISITADO, StopStatus.NO_COMPRO]);
    assert.ok(!COMPLETED_VISIT_STATUSES.includes(StopStatus.VOLVER_MAS_TARDE));
  });
});

describe('buildStopStatusUpdate', () => {
  it('VISITADO: records the visit date', () => {
    assert.deepEqual(buildStopStatusUpdate(StopStatus.VISITADO, NOW), {
      status: StopStatus.VISITADO,
      visitedAt: NOW,
    });
  });

  it('NO_COMPRO: records the visit date as a completed visit', () => {
    assert.deepEqual(buildStopStatusUpdate(StopStatus.NO_COMPRO, NOW), {
      status: StopStatus.NO_COMPRO,
      visitedAt: NOW,
    });
  });

  it('VOLVER_MAS_TARDE: records deferredAt and no visit', () => {
    assert.deepEqual(buildStopStatusUpdate(StopStatus.VOLVER_MAS_TARDE, NOW), {
      status: StopStatus.VOLVER_MAS_TARDE,
      visitedAt: null,
      deferredAt: NOW,
    });
  });

  it('PENDIENTE: clears every previous outcome', () => {
    assert.deepEqual(buildStopStatusUpdate(StopStatus.PENDIENTE, NOW), {
      status: StopStatus.PENDIENTE,
      visitedAt: null,
      deferredAt: null,
    });
  });

  it('OMITIDO: keeps the previous behavior (no visit date)', () => {
    assert.deepEqual(buildStopStatusUpdate(StopStatus.OMITIDO, NOW), {
      status: StopStatus.OMITIDO,
      visitedAt: null,
    });
  });

  it('uses the current date when none is given', () => {
    const before = Date.now();
    const update = buildStopStatusUpdate(StopStatus.VISITADO);
    assert.ok(update.visitedAt instanceof Date);
    assert.ok(update.visitedAt.getTime() >= before && update.visitedAt.getTime() <= Date.now());
  });
});

describe('visit outcome workflows', () => {
  const pending = { status: StopStatus.PENDIENTE, visitedAt: null, deferredAt: null };
  const later = new Date('2026-12-16T17:00:00.000Z');

  it('a postponed stop stays pending for revisit and is completed on the second visit', () => {
    const postponed = apply(pending, buildStopStatusUpdate(StopStatus.VOLVER_MAS_TARDE, NOW));
    assert.equal(postponed.status, StopStatus.VOLVER_MAS_TARDE);
    assert.equal(postponed.visitedAt, null);
    assert.equal(postponed.deferredAt, NOW);

    const completed = apply(postponed, buildStopStatusUpdate(StopStatus.VISITADO, later));
    assert.equal(completed.status, StopStatus.VISITADO);
    assert.equal(completed.visitedAt, later);
    assert.equal(completed.deferredAt, NOW, 'history of the postponement is kept');
  });

  it('a postponed stop can end as NO_COMPRO on the second visit', () => {
    const postponed = apply(pending, buildStopStatusUpdate(StopStatus.VOLVER_MAS_TARDE, NOW));
    const done = apply(postponed, buildStopStatusUpdate(StopStatus.NO_COMPRO, later));
    assert.equal(done.status, StopStatus.NO_COMPRO);
    assert.equal(done.visitedAt, later);
  });

  it('postponing a stop again refreshes deferredAt', () => {
    const first = apply(pending, buildStopStatusUpdate(StopStatus.VOLVER_MAS_TARDE, NOW));
    const second = apply(first, buildStopStatusUpdate(StopStatus.VOLVER_MAS_TARDE, later));
    assert.equal(second.deferredAt, later);
  });

  it('resetting to PENDIENTE undoes a completed visit', () => {
    const done = apply(pending, buildStopStatusUpdate(StopStatus.NO_COMPRO, NOW));
    const reset = apply(done, buildStopStatusUpdate(StopStatus.PENDIENTE, later));
    assert.deepEqual(reset, pending);
  });
});
