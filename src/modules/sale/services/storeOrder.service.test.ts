import assert from 'node:assert/strict';
import { describe, it, type TestContext } from 'node:test';
import { BadRequestError } from '../../../shared/errors/app.error';
import { Product } from '../../product/models/product.model';
import { Order } from '../models/order.model';
import { storeOrderService } from './storeOrder.service';

const BIDON = '64b0000000000000000000a1';
const SIFON = '64b0000000000000000000a2';

function setupStore(t: TestContext, products: Array<{ _id: string; name: string; price: number; stock: number }>) {
  t.mock.method(Product, 'find', (async () => products) as never);
  return t.mock.method(Order, 'create', (async (data: unknown) => data) as never);
}

describe('Pedidos de la tienda: control de stock', () => {
  it('toma el precio del catálogo y calcula el total', async (t) => {
    const create = setupStore(t, [
      { _id: BIDON, name: 'Bidón 20 L', price: 5000, stock: 10 },
      { _id: SIFON, name: 'Sifón', price: 900, stock: 10 },
    ]);

    await storeOrderService.createPublicOrder({
      customerName: 'Ana',
      items: [
        { product: BIDON, quantity: 2 },
        { product: SIFON, quantity: 3 },
      ],
    });

    const saved = create.mock.calls[0].arguments[0] as { total: number; items: Array<{ price: number }> };
    assert.equal(saved.total, 12700);
    assert.deepEqual(
      saved.items.map((item) => item.price),
      [5000, 900],
    );
  });

  it('no deja pedir más unidades que el stock disponible', async (t) => {
    const create = setupStore(t, [{ _id: BIDON, name: 'Bidón 20 L', price: 5000, stock: 3 }]);

    await assert.rejects(
      storeOrderService.createPublicOrder({ customerName: 'Ana', items: [{ product: BIDON, quantity: 4 }] }),
      /Stock insuficiente para Bidón 20 L/,
    );
    assert.equal(create.mock.callCount(), 0);
  });

  it('permite pedir exactamente el stock disponible', async (t) => {
    const create = setupStore(t, [{ _id: BIDON, name: 'Bidón 20 L', price: 5000, stock: 3 }]);

    await storeOrderService.createPublicOrder({ customerName: 'Ana', items: [{ product: BIDON, quantity: 3 }] });

    assert.equal(create.mock.callCount(), 1);
  });

  it('rechaza productos que no están disponibles en la tienda', async (t) => {
    const create = setupStore(t, []);

    await assert.rejects(
      storeOrderService.createPublicOrder({ customerName: 'Ana', items: [{ product: BIDON, quantity: 1 }] }),
      BadRequestError,
    );
    assert.equal(create.mock.callCount(), 0);
  });

  it('rechaza cantidades inválidas', async (t) => {
    setupStore(t, [{ _id: BIDON, name: 'Bidón 20 L', price: 5000, stock: 10 }]);

    for (const quantity of [0, -2, 1.5]) {
      await assert.rejects(
        storeOrderService.createPublicOrder({ customerName: 'Ana', items: [{ product: BIDON, quantity }] }),
        /Cantidad inválida/,
        `cantidad ${quantity}`,
      );
    }
  });
});
