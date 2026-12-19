import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { BadRequestError } from '../../../shared/errors/app.error';
import { buildStatement } from '../../client/helpers/clientAccount.helpers';
import { buildSaleAmounts } from './sale.helpers';

describe('buildSaleAmounts: total de la boleta', () => {
  it('calcula el total sumando precio x cantidad de cada producto', () => {
    const amounts = buildSaleAmounts(
      [
        { quantity: 2, price: 5000 },
        { quantity: 3, price: 900 },
      ],
      PaymentMethod.EFECTIVO,
    );
    assert.equal(amounts.total, 12700);
  });

  it('redondea a centavos sin errores de coma flotante', () => {
    // 0.1 x 3 en JavaScript da 0.30000000000000004
    const amounts = buildSaleAmounts([{ quantity: 3, price: 0.1 }], PaymentMethod.EFECTIVO);
    assert.equal(amounts.total, 0.3);
  });

  it('acepta productos de precio 0 (por ejemplo, una bonificación)', () => {
    const amounts = buildSaleAmounts(
      [
        { quantity: 1, price: 3500 },
        { quantity: 1, price: 0 },
      ],
      PaymentMethod.EFECTIVO,
    );
    assert.equal(amounts.total, 3500);
  });
});

describe('buildSaleAmounts: importe cobrado según el medio de pago', () => {
  const items = [{ quantity: 2, price: 1500 }];

  it('efectivo sin importe cobrado se toma como pagado completo', () => {
    assert.deepEqual(buildSaleAmounts(items, PaymentMethod.EFECTIVO), {
      total: 3000,
      paid: 3000,
      paymentMethod: PaymentMethod.EFECTIVO,
    });
  });

  it('transferencia sin importe cobrado se toma como pagada completa', () => {
    assert.equal(buildSaleAmounts(items, PaymentMethod.TRANSFERENCIA).paid, 3000);
  });

  it('fiado sin importe cobrado queda todo a cuenta', () => {
    assert.equal(buildSaleAmounts(items, PaymentMethod.FIADO).paid, 0);
  });

  it('sin medio de pago usa efectivo', () => {
    const amounts = buildSaleAmounts(items);
    assert.equal(amounts.paymentMethod, PaymentMethod.EFECTIVO);
    assert.equal(amounts.paid, 3000);
  });

  it('respeta un pago parcial (entrega a cuenta)', () => {
    assert.equal(buildSaleAmounts(items, PaymentMethod.FIADO, 1000).paid, 1000);
  });

  it('acepta un cobro de 0 explícito en efectivo', () => {
    assert.equal(buildSaleAmounts(items, PaymentMethod.EFECTIVO, 0).paid, 0);
  });
});

describe('buildSaleAmounts: datos inválidos', () => {
  const items = [{ quantity: 1, price: 1000 }];

  it('rechaza una boleta sin productos', () => {
    assert.throws(() => buildSaleAmounts([], PaymentMethod.EFECTIVO), BadRequestError);
  });

  it('rechaza cantidades en 0, negativas o con decimales', () => {
    for (const quantity of [0, -1, 1.5]) {
      assert.throws(
        () => buildSaleAmounts([{ quantity, price: 100 }], PaymentMethod.EFECTIVO),
        BadRequestError,
        `cantidad ${quantity}`,
      );
    }
  });

  it('rechaza precios negativos o no numéricos', () => {
    for (const price of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      assert.throws(
        () => buildSaleAmounts([{ quantity: 1, price }], PaymentMethod.EFECTIVO),
        BadRequestError,
        `precio ${price}`,
      );
    }
  });

  it('rechaza cobrar más que el total (dejaría saldo negativo)', () => {
    assert.throws(() => buildSaleAmounts(items, PaymentMethod.EFECTIVO, 1000.01), BadRequestError);
  });

  it('rechaza un importe cobrado negativo', () => {
    assert.throws(() => buildSaleAmounts(items, PaymentMethod.EFECTIVO, -1), BadRequestError);
  });
});

describe('consistencia entre la boleta y la cuenta corriente del cliente', () => {
  it('el saldo del cliente es lo que quedó sin cobrar de sus boletas', () => {
    const fiado = buildSaleAmounts([{ quantity: 4, price: 900 }], PaymentMethod.FIADO, 600);
    const contado = buildSaleAmounts([{ quantity: 1, price: 5000 }], PaymentMethod.EFECTIVO);

    const statement = buildStatement(
      [
        { _id: 'v1', ...fiado, createdAt: new Date('2026-01-01') },
        { _id: 'v2', ...contado, createdAt: new Date('2026-01-02') },
      ],
      [],
    );

    // Fiado: 3600 - 600 = 3000 a cuenta. Contado: no suma deuda.
    assert.equal(statement.balance, 3000);
    assert.deepEqual(
      statement.movements.map((line) => line.balance),
      [3000, 3000],
    );
  });
});
