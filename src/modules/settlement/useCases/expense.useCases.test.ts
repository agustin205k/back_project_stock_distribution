import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';
import { ExpenseCategory } from '../../../shared/enums/expenseCategory.enum';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { currentMonth, monthRange } from '../../../shared/utils/month.util';
import { saleService } from '../../sale/services/sale.service';
import { cashRegisterService } from '../services/cashRegister.service';
import { expenseService, type ExpenseData } from '../services/expense.service';
import { purchaseService } from '../services/purchase.service';
import { expenseUseCases } from './expense.useCases';
import { monthlyResultUseCases } from './monthlyResult.useCases';

const stub = (target: object, name: string, value: unknown) =>
  mock.method(target as Record<string, () => unknown>, name, async () => value);

const expense: ExpenseData = {
  category: ExpenseCategory.COMBUSTIBLE,
  description: 'Nafta',
  amountCents: 1000,
  paymentMethod: PaymentMethod.EFECTIVO,
  recordedBy: 'u',
};

afterEach(() => mock.restoreAll());

test('un gasto en efectivo necesita la caja abierta; por transferencia no', async () => {
  stub(cashRegisterService, 'findOpen', null);
  const create = stub(expenseService, 'create', {});

  await assert.rejects(expenseUseCases.create(expense), /abrir la caja/);
  assert.equal(create.mock.callCount(), 0);

  await expenseUseCases.create({ ...expense, paymentMethod: PaymentMethod.TRANSFERENCIA });
  assert.equal(create.mock.callCount(), 1);
});

test('no anula dos veces el mismo gasto', async () => {
  stub(expenseService, 'findById', {});
  stub(expenseService, 'cancel', null);
  await assert.rejects(expenseUseCases.cancel('1', 'u'), /ya está anulado/);
});

test('el resultado resta compras y gastos a lo vendido', async () => {
  stub(saleService, 'totalOfMonth', 1500.5);
  stub(purchaseService, 'totalCentsBetween', 100_000);
  stub(expenseService, 'totalCentsBetween', 80_000);

  assert.equal((await monthlyResultUseCases.get('2026-12')).resultCents, -29_950);
});

test('el mes se cuenta en hora de Argentina', () => {
  assert.equal(currentMonth(new Date('2027-01-01T02:59:00Z')), '2026-12');
  assert.equal(monthRange('2026-12').to.toISOString(), '2027-01-01T03:00:00.000Z');
});
