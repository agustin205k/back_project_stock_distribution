import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calculateSupplierAccount } from './supplierAccount.helpers';

describe('calculateSupplierAccount', () => {
  it('el saldo es lo comprado menos lo pagado', () => {
    assert.deepEqual(
      calculateSupplierAccount([
        { type: 'cargo', totalCents: 500000 },
        { type: 'pago', totalCents: 200000 },
      ]),
      { purchasedCents: 500000, paidCents: 200000, balanceCents: 300000 },
    );
  });

  it('queda negativo si se pagó de más', () => {
    assert.equal(calculateSupplierAccount([{ type: 'pago', totalCents: 100 }]).balanceCents, -100);
  });

  it('sin movimientos queda en cero', () => {
    assert.equal(calculateSupplierAccount([]).balanceCents, 0);
  });
});
