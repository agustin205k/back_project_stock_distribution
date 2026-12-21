import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { DeliveryStatus } from '../../../shared/enums/deliveryStatus.enum';
import { OrderStatus } from '../../../shared/enums/orderStatus.enum';
import { StopStatus } from '../../../shared/enums/stopStatus.enum';
import { orderService } from '../../sale/services/order.service';
import { deliveryService } from '../services/delivery.service';
import { deliveryOrderUseCases } from './deliveryOrder.useCases';

const DELIVERY = 'd'.repeat(24);
const ORDER = 'a'.repeat(24);
const CLIENT = 'c'.repeat(24);

interface Setup {
  delivery?: DeliveryStatus;
  order?: OrderStatus;
  client?: unknown;
  activeStop?: unknown;
  clientActive?: boolean;
  clientStop?: unknown;
}

function setup({
  delivery = DeliveryStatus.PLANIFICADO,
  order = OrderStatus.CONFIRMADO,
  client = { _id: CLIENT },
  activeStop = null,
  clientActive = true,
  clientStop = null,
}: Setup = {}) {
  mock.method(deliveryService, 'findById', (async () => ({ _id: DELIVERY, status: delivery })) as never);
  mock.method(orderService, 'findById', (async () => ({ _id: ORDER, status: order, client })) as never);
  mock.method(deliveryService, 'findActiveStopByOrder', (async () => activeStop) as never);
  mock.method(deliveryService, 'findClientById', (async () => ({ active: clientActive })) as never);
  mock.method(deliveryService, 'findStopByClient', (async () => clientStop) as never);
  mock.method(deliveryService, 'findLastStop', (async () => ({ orderIndex: 2 })) as never);
  mock.method(deliveryService, 'attachOrder', (async (stop: string, order: string) => ({ stop, order })) as never);
  return mock.method(deliveryService, 'createStop', (async (data: unknown) => data) as never);
}

describe('deliveryOrderUseCases.addOrder', () => {
  afterEach(() => mock.restoreAll());

  it('suma el pedido con su cliente al final de la ruta', async () => {
    setup();
    assert.deepEqual(await deliveryOrderUseCases.addOrder(DELIVERY, ORDER), {
      delivery: DELIVERY,
      client: CLIENT,
      order: ORDER,
      orderIndex: 3,
    });
  });

  it('si el cliente ya tiene parada sin pedido, le agrega el pedido', async () => {
    setup({ clientStop: { _id: 'p'.repeat(24), order: null, status: StopStatus.PENDIENTE } });
    assert.deepEqual(await deliveryOrderUseCases.addOrder(DELIVERY, ORDER), { stop: 'p'.repeat(24), order: ORDER });
  });

  it('no repite al cliente si su parada ya tiene otro pedido', async () => {
    setup({ clientStop: { _id: 'p'.repeat(24), order: 'b'.repeat(24), status: StopStatus.PENDIENTE } });
    await assert.rejects(deliveryOrderUseCases.addOrder(DELIVERY, ORDER), { statusCode: 409 });
  });

  it('no suma pedidos de clientes inactivos', async () => {
    setup({ clientActive: false });
    await assert.rejects(deliveryOrderUseCases.addOrder(DELIVERY, ORDER), /inactivo/);
  });

  it('no suma pedidos sin confirmar o anulados', async () => {
    for (const order of [OrderStatus.PENDIENTE, OrderStatus.ANULADO]) {
      setup({ order });
      await assert.rejects(deliveryOrderUseCases.addOrder(DELIVERY, ORDER), /confirmados/);
      mock.restoreAll();
    }
  });

  it('pide vincular un cliente si el pedido es de la tienda web', async () => {
    setup({ client: null });
    await assert.rejects(deliveryOrderUseCases.addOrder(DELIVERY, ORDER), /vinculalo/);
  });

  it('no suma a repartos terminados', async () => {
    setup({ delivery: DeliveryStatus.FINALIZADO });
    await assert.rejects(deliveryOrderUseCases.addOrder(DELIVERY, ORDER), /planificados o en ruta/);
  });

  it('no pone el mismo pedido en dos repartos', async () => {
    const createStop = setup({ activeStop: { _id: 'x' } });
    await assert.rejects(deliveryOrderUseCases.addOrder(DELIVERY, ORDER), { statusCode: 409 });
    assert.equal(createStop.mock.callCount(), 0);
  });
});

describe('deliveryOrderUseCases.assertCanReactivate', () => {
  afterEach(() => mock.restoreAll());

  const omitted = { _id: 'e'.repeat(24), order: ORDER, status: StopStatus.OMITIDO };

  it('no deja volver a la ruta una parada cuyo pedido ya está en otro reparto', async () => {
    setup({ activeStop: { _id: 'x' } });
    await assert.rejects(
      deliveryOrderUseCases.assertCanReactivate(omitted, StopStatus.PENDIENTE),
      { statusCode: 409 },
    );
  });

  it('deja cambiar paradas sin pedido o que no estaban omitidas', async () => {
    setup({ activeStop: { _id: 'x' } });
    await deliveryOrderUseCases.assertCanReactivate({ ...omitted, order: null }, StopStatus.PENDIENTE);
    await deliveryOrderUseCases.assertCanReactivate(
      { ...omitted, status: StopStatus.PENDIENTE },
      StopStatus.VISITADO,
    );
  });
});
