import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { hasRepeatedArticles, itemSubtotalCents, purchaseTotalCents } from './purchase.helpers';

describe('totales de la compra', () => {
  it('multiplica cantidad por costo en centavos', () => {
    assert.equal(itemSubtotalCents({ quantity: 12, unitCostCents: 15050 }), 180600);
  });

  it('redondea a centavos enteros cuando la cantidad tiene decimales', () => {
    assert.equal(itemSubtotalCents({ quantity: 2.5, unitCostCents: 333 }), 833);
  });

  it('suma los subtotales', () => {
    assert.equal(purchaseTotalCents([{ subtotalCents: 1000 }, { subtotalCents: 250 }]), 1250);
  });
});

describe('hasRepeatedArticles', () => {
  it('detecta el mismo artículo dos veces', () => {
    const item = { articleType: 'product' as const, article: 'a1' };
    assert.equal(hasRepeatedArticles([item, { ...item, article: 'A1' }]), true);
  });

  it('acepta artículos distintos', () => {
    assert.equal(
      hasRepeatedArticles([
        { articleType: 'product', article: 'a1' },
        { articleType: 'container', article: 'a2' },
      ]),
      false,
    );
  });
});
