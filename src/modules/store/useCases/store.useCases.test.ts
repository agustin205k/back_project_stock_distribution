import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { orderService, type OrderData } from '../../order/services/order.service';
import { productsServices } from '../../product/services/product.service';
import { storeUseCases } from './store.useCases';

const stub = (target: object, name: string, value: unknown) =>
  mock.method(target as Record<string, () => unknown>, name, async () => value);

afterEach(() => mock.restoreAll());

const input = {
  customerName: 'Ana',
  customerPhone: '3814123456',
  address: 'San Martín 100',
  lat: -26.8,
  lng: -65.2,
  paymentMethod: PaymentMethod.TRANSFERENCIA,
  items: [{ product: 'p', quantity: 2, price: 1 }],
};

test('el pedido de la tienda guarda los datos del cliente y el precio de la base', async () => {
  stub(productsServices, 'getById', { _id: 'p', name: 'Soda', price: 900, active: true });
  let saved: OrderData | undefined;
  mock.method(orderService, 'create', (async (data: OrderData) => (saved = data)) as never);

  assert.deepEqual(await storeUseCases.createOrder(input), {
    message: 'Pedido recibido',
    total: 1800,
  });
  assert.equal(saved?.origin, 'TIENDA_WEB');
  assert.equal(saved?.client, null);
  assert.equal(saved?.customerPhone, '3814123456');
  assert.equal(saved?.lat, -26.8);
});

test('la tienda muestra solo los datos públicos del producto', async () => {
  stub(productsServices, 'listActive', [
    { _id: 'p', name: 'Soda', price: 900, active: true, imagePublicId: 'interno' },
  ]);
  assert.deepEqual(Object.keys((await storeUseCases.listProducts())[0]!), [
    '_id',
    'name',
    'price',
    'asset',
    'imageUrl',
  ]);
});
