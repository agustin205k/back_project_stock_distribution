import assert from 'node:assert/strict';
import { describe, it, type TestContext } from 'node:test';
import type { AuthenticatedUser } from '../../../middleware/jwt.middleware';
import { DeliveryStatus } from '../../../shared/enums/deliveryStatus.enum';
import { UserRole } from '../../../shared/enums/role.enum';
import { BadRequestError, ConflictError } from '../../../shared/errors/app.error';
import { deliveryService } from '../services/delivery.service';
import { deliveryUseCases } from './delivery.useCases';

const admin = { id: 'admin-1', role: UserRole.ADMIN } as AuthenticatedUser;

/** Simula un reparto con el estado dado y devuelve el mock de `updateStatus`. */
function setupDelivery(t: TestContext, status: DeliveryStatus) {
  t.mock.method(deliveryService, 'findById', (async () => ({ _id: 'd1', driver: 'driver-1', status })) as never);
  t.mock.method(deliveryService, 'listAllPositions', (async () => []) as never);
  return t.mock.method(deliveryService, 'updateStatus', (async (_id: string, next: DeliveryStatus) => ({
    status: next,
  })) as never);
}

describe('Reparto: cambios de estado y caja', () => {
  it('no deja marcar un reparto como rendido a mano: lo hace el cierre de caja', async (t) => {
    const update = setupDelivery(t, DeliveryStatus.FINALIZADO);
    await assert.rejects(deliveryUseCases.updateStatus('d1', DeliveryStatus.RENDIDO, admin), BadRequestError);
    assert.equal(update.mock.callCount(), 0);
  });

  it('no deja cambiar el estado de un reparto ya rendido', async (t) => {
    const update = setupDelivery(t, DeliveryStatus.RENDIDO);
    await assert.rejects(deliveryUseCases.updateStatus('d1', DeliveryStatus.EN_RUTA, admin), ConflictError);
    assert.equal(update.mock.callCount(), 0);
  });

  it('sigue permitiendo finalizar un reparto en ruta', async (t) => {
    const update = setupDelivery(t, DeliveryStatus.EN_RUTA);
    await deliveryUseCases.updateStatus('d1', DeliveryStatus.FINALIZADO, admin);
    assert.equal(update.mock.callCount(), 1);
    assert.equal(update.mock.calls[0].arguments[1], DeliveryStatus.FINALIZADO);
  });
});
