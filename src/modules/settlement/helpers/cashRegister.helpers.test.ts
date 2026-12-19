import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { calculateExpectedCash, calculateSaleTotals } from './cashRegister.helpers';

describe('calculateSaleTotals', () => {
  it('separa efectivo, transferencia y fiado', () => {
    assert.deepEqual(
      calculateSaleTotals([
        { total: 3500, paid: 3500, paymentMethod: PaymentMethod.EFECTIVO },
        { total: 5000, paid: 2000, paymentMethod: PaymentMethod.TRANSFERENCIA },
        { total: 900.5, paid: 0, paymentMethod: PaymentMethod.FIADO },
      ]),
      {
        cashTotalCents: 350000,
        transferTotalCents: 200000,
        fiadoTotalCents: 390050,
        totalCents: 940050,
      },
    );
  });
});

describe('calculateExpectedCash', () => {
  it('suma lo que entró y resta lo que salió', () => {
    assert.equal(
      calculateExpectedCash({
        openingCashCents: 1000,
        cashTotalCents: 5000,
        clientPaymentsCents: 300,
        supplierPaymentsCents: 2000,
        expensesCents: 500,
      }),
      3800,
    );
  });
});
