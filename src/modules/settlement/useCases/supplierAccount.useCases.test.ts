import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { cashRegisterService } from '../services/cashRegister.service';
import { supplierService } from '../services/supplier.service';
import { supplierMovementService } from '../services/supplierMovement.service';
import { supplierAccountUseCases } from './supplierAccount.useCases';

const stub = (target: object, name: string, value: unknown) =>
  mock.method(target as Record<string, () => unknown>, name, async () => value);

afterEach(() => mock.restoreAll());

test('un pago en efectivo necesita la caja abierta; por transferencia no', async () => {
  stub(supplierService, 'findById', { _id: 's', name: 'Gas Norte' });
  stub(cashRegisterService, 'findOpen', null);
  const create = stub(supplierMovementService, 'create', {});
  const pay = (paymentMethod: PaymentMethod.EFECTIVO | PaymentMethod.TRANSFERENCIA) =>
    supplierAccountUseCases.registerPayment('s', { amountCents: 1000, paymentMethod }, 'u');

  await assert.rejects(pay(PaymentMethod.EFECTIVO), /abrir la caja/);
  assert.equal(create.mock.callCount(), 0);

  await pay(PaymentMethod.TRANSFERENCIA);
  assert.equal(create.mock.callCount(), 1);
});
