import { calculateSupplierAccount } from '../helpers/supplierAccount.helpers';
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
  /** Comprado, pagado y saldo del proveedor, con sus últimos movimientos. */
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
