import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BadRequestError } from '../../../shared/errors/app.error';
import { Product } from '../../product/models/product.model';
import { withProductNames } from './productNames.service';

const SODA = '64b000000000000000000001';
const AGUA = '64b000000000000000000002';

function mockProducts(t: { mock: { method: typeof import('node:test').mock.method } }, rows: unknown[]) {
  t.mock.method(Product, 'find', () => ({ select: () => ({ lean: async () => rows }) }));
}

describe('withProductNames: copia el nombre del producto en cada ítem', () => {
  it('agrega el nombre actual de cada producto', async (t) => {
    mockProducts(t, [
      { _id: SODA, name: 'Soda 2L' },
      { _id: AGUA, name: 'Agua 20L' },
    ]);

    const items = await withProductNames([
      { product: SODA as never, quantity: 2, price: 1000 },
      { product: AGUA as never, quantity: 1, price: 5000 },
    ]);

    assert.deepEqual(items, [
      { product: SODA, name: 'Soda 2L', quantity: 2, price: 1000 },
      { product: AGUA, name: 'Agua 20L', quantity: 1, price: 5000 },
    ]);
  });

  it('rechaza un producto que no existe', async (t) => {
    mockProducts(t, [{ _id: SODA, name: 'Soda 2L' }]);

    await assert.rejects(
      withProductNames([{ product: AGUA as never, quantity: 1, price: 5000 }]),
      BadRequestError,
    );
  });
});
