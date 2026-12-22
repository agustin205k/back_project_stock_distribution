import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ProductAsset } from '../../../shared/enums/productAsset.enum';
import { Product } from '../models/product.model';
import { pickProductFields, priceChanged } from './product.helpers';

describe('pickProductFields', () => {
  it('descarta campos que no son editables', () => {
    assert.deepEqual(
      pickProductFields({ name: 'Bidón 20 L', price: 5000, priceHistory: [], _id: 'x' }),
      { name: 'Bidón 20 L', price: 5000 },
    );
  });

  it('conserva valores falsy válidos', () => {
    assert.deepEqual(pickProductFields({ active: false, stock: 0, container: null }), {
      active: false,
      stock: 0,
      container: null,
    });
  });
});

describe('dibujo del producto', () => {
  it('conserva el dibujo elegido', () => {
    assert.deepEqual(pickProductFields({ asset: 'soda' }), { asset: ProductAsset.SODA });
  });

  it('vacío o null lo quita, y si no llega no se toca', () => {
    assert.deepEqual(pickProductFields({ asset: '' }), { asset: null });
    assert.deepEqual(pickProductFields({ asset: null }), { asset: null });
    assert.deepEqual(pickProductFields({ price: 100 }), { price: 100 });
  });

  it('el modelo acepta un dibujo conocido o ninguno, y rechaza el resto', () => {
    const errorFor = (asset?: unknown) =>
      new Product({ name: 'Soda', price: 100, asset }).validateSync()?.errors.asset;
    assert.equal(errorFor('soda'), undefined);
    assert.equal(errorFor(null), undefined);
    assert.equal(errorFor(), undefined);
    assert.ok(errorFor('otro'));
  });
});

describe('priceChanged', () => {
  it('detecta un cambio de precio', () => {
    assert.equal(priceChanged(3500, 3800), true);
  });

  it('ignora precios iguales, ausentes o diferencias menores a un centavo', () => {
    assert.equal(priceChanged(3500, 3500), false);
    assert.equal(priceChanged(3500, undefined), false);
    assert.equal(priceChanged(900.1, 900.1000001), false);
  });
});
