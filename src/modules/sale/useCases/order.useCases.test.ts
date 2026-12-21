import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { OrderStatus } from '../../../shared/enums/orderStatus.enum';
import { clientService } from '../../client/services/client.service';
import { deliveryService } from '../../delivery/services/delivery.service';
import { orderService } from '../services/order.service';
import { orderUseCases } from './order.useCases';

const ORDER = 'a'.repeat(24);
const CLIENT = 'c'.repeat(24);

function setup({ status = OrderStatus.CONFIRMADO, active = true, inDelivery = false } = {}) {
  mock.method(orderService, 'findById', (async () => ({ _id: ORDER, status })) as never);
  mock.method(clientService, 'findById', (async () => ({ _id: CLIENT, active })) as never);
  mock.method(deliveryService, 'findActiveStopByOrder', (async () => (inDelivery ? {} : null)) as never);
  return mock.method(orderService, 'setClient', (async (id: string, client: string) => ({ id, client })) as never);
}

describe('orderUseCases.linkClient', () => {
  afterEach(() => mock.restoreAll());

  it('vincula el pedido al cliente', async () => {
    setup();
    assert.deepEqual(await orderUseCases.linkClient(ORDER, CLIENT), { id: ORDER, client: CLIENT });
  });

  it('no vincula pedidos anulados ni clientes inactivos', async () => {
    setup({ status: OrderStatus.ANULADO });
    await assert.rejects(orderUseCases.linkClient(ORDER, CLIENT), /anulado/);
    mock.restoreAll();
    setup({ active: false });
    await assert.rejects(orderUseCases.linkClient(ORDER, CLIENT), /inactivo/);
  });

  it('no cambia el cliente de un pedido que ya está en un reparto', async () => {
    const setClient = setup({ inDelivery: true });
    await assert.rejects(orderUseCases.linkClient(ORDER, CLIENT), { statusCode: 409 });
    assert.equal(setClient.mock.callCount(), 0);
  });
});
