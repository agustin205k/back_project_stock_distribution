import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';
import { OrderStatus } from '../../../shared/enums/orderStatus.enum';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { clientsServices } from '../../client/services/client.service';
import { productsServices } from '../../product/services/product.service';
import { orderService, type OrderData } from '../services/order.service';
import { orderUseCases } from './order.useCases';

const stub = (target: object, name: string, value: unknown) =>
  mock.method(target as Record<string, () => unknown>, name, async () => value);

afterEach(() => mock.restoreAll());

test('usa el precio de la base o el especial del cliente, nunca el recibido', async () => {
  stub(productsServices, 'getById', { _id: 'p', name: 'Soda', price: 900, active: true });
  stub(clientsServices, 'getById', { _id: 'c', specialPrices: new Map([['p', 800]]) });
  mock.method(orderService, 'create', (async (data: OrderData) => data) as never);
  const items = [{ product: 'p', quantity: 2, price: 1 }];
  const paymentMethod = PaymentMethod.EFECTIVO;

  assert.equal((await orderUseCases.create({ items, paymentMethod })).total, 1800);
  assert.equal((await orderUseCases.create({ client: 'c', items, paymentMethod })).total, 1600);
});

test('rechaza productos dados de baja', async () => {
  stub(productsServices, 'getById', { _id: 'p', price: 900, active: false });
  await assert.rejects(
    orderUseCases.create({
      items: [{ product: 'p', quantity: 1 }],
      paymentMethod: PaymentMethod.EFECTIVO,
    }),
    /no está disponible/,
  );
});

test('un pedido pendiente se confirma, pero no se entrega sin confirmar', async () => {
  stub(orderService, 'findById', { status: OrderStatus.PENDIENTE });
  const change = stub(orderService, 'changeStatus', {});

  await orderUseCases.changeStatus('1', OrderStatus.CONFIRMADO);
  await assert.rejects(orderUseCases.changeStatus('1', OrderStatus.ENTREGADO), /cambió de estado/);
  assert.equal(change.mock.callCount(), 1);
});
