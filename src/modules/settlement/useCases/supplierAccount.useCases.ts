import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { ConflictError } from '../../../shared/errors/app.error';
import { calculateSupplierAccount } from '../helpers/supplierAccount.helpers';
import { cashRegisterService } from '../services/cashRegister.service';
import {
  supplierMovementService,
  type SupplierMovementData,
} from '../services/supplierMovement.service';
import { supplierUseCases } from './supplier.useCases';

export type SupplierPaymentInput = Pick<
  SupplierMovementData,
  'amountCents' | 'paymentMethod' | 'notes'
>;

export const supplierAccountUseCases = {
  async getAccount(id: string) {
    const supplier = await supplierUseCases.getById(id);
    const [totals, movements] = await Promise.all([
      supplierMovementService.totalsBySupplier(id),
      supplierMovementService.listBySupplier(id),
    ]);
    return {
      supplier: { _id: supplier._id, name: supplier.name },
      ...calculateSupplierAccount(totals),
      movements,
    };
  },

  async registerPayment(id: string, payment: SupplierPaymentInput, recordedBy: string) {
    await supplierUseCases.getById(id);
    if (
      payment.paymentMethod === PaymentMethod.EFECTIVO &&
      !(await cashRegisterService.findOpen())
    ) {
      throw new ConflictError('Para pagar en efectivo primero hay que abrir la caja');
    }
    return supplierMovementService.create({
      supplier: id,
      type: 'pago',
      amountCents: payment.amountCents,
      paymentMethod: payment.paymentMethod,
      notes: payment.notes || 'Pago',
      recordedBy,
    });
  },
};
