import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { accountMovementServices } from '../../account/services/accountMovement.service';
import { deliveryServices } from '../../delivery/services/delivery.service';
import { saleService } from '../../sale/services/sale.service';
import { cashRegisterService } from '../services/cashRegister.service';
import { expenseService } from '../services/expense.service';
import { supplierMovementService } from '../services/supplierMovement.service';
import { cashRegisterUseCases } from './cashRegister.useCases';

const stub = (target: object, name: string, value: unknown) =>
  mock.method(target as Record<string, () => unknown>, name, async () => value);

const open = { _id: '1', status: 'ABIERTO', openedAt: new Date(), openingCashCents: 100_000 };

beforeEach(() => {
  stub(cashRegisterService, 'findOpen', null);
  stub(cashRegisterService, 'findById', open);
  mock.method(cashRegisterService, 'close', (async (_id: string, data: unknown) => data) as never);
  stub(deliveryServices, 'findActive', null);
  stub(saleService, 'listSoldBetween', [
    { total: 5000, initialPayment: 5000, paymentMethod: 'efectivo' },
    { total: 3000, initialPayment: 3000, paymentMethod: 'transferencia' },
    { total: 2000, initialPayment: 500, paymentMethod: 'fiado' },
  ]);
  stub(accountMovementServices, 'cashPaymentsBetween', 1200.5);
  stub(supplierMovementService, 'cashPaymentsCentsBetween', 40_000);
  stub(expenseService, 'cashCentsBetween', 10_050);
  stub(expenseService, 'transferCentsBetween', 70_000);
});

afterEach(() => mock.restoreAll());

test('al cerrar calcula el efectivo esperado y la diferencia', async () => {
  const closed = await cashRegisterUseCases.close('1', { countedCashCents: 700_000 }, 'u');

  // 1000 + 5000 + 500 + 1200,50 - 400 - 100,50 = 7200
  assert.equal(closed.expectedCashCents, 720_000);
  assert.equal(closed.differenceCents, -20_000);
  assert.equal(closed.transferTotalCents, 300_000);
  // Los gastos por transferencia se informan, pero no descuentan efectivo.
  assert.equal(closed.transferExpensesCents, 70_000);
  assert.equal(closed.fiadoTotalCents, 150_000);
  assert.equal(closed.totalCents, 1_000_000);
});

test('no cierra con un reparto en curso', async () => {
  stub(deliveryServices, 'findActive', { _id: 'r' });
  await assert.rejects(
    cashRegisterUseCases.close('1', { countedCashCents: 0 }, 'u'),
    /finalizar el reparto/,
  );
});

test('no cierra dos veces la misma caja', async () => {
  stub(cashRegisterService, 'findById', { ...open, status: 'CERRADO' });
  await assert.rejects(cashRegisterUseCases.close('1', { countedCashCents: 0 }, 'u'), /ya está cerrada/);
});

test('no abre otra si ya hay una abierta, tampoco si se abren a la vez', async () => {
  mock.method(cashRegisterService, 'create', (async () => {
    throw Object.assign(new Error('duplicado'), { code: 11000 });
  }) as never);
  await assert.rejects(cashRegisterUseCases.open(0, 'u'), /Ya hay una caja abierta/);
  stub(cashRegisterService, 'findOpen', open);
  await assert.rejects(cashRegisterUseCases.open(0, 'u'), /Ya hay una caja abierta/);
});
