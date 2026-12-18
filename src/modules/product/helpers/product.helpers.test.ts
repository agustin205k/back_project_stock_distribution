import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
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
