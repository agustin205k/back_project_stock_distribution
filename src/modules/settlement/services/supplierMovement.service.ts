import type { Types } from 'mongoose';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { SupplierMovementModel } from '../models/supplierMovement.model';

export interface SupplierMovementData {
  supplier: Types.ObjectId | string;
  type: 'cargo' | 'pago';
  amountCents: number;
  purchase?: Types.ObjectId | string;
  paymentMethod?: PaymentMethod.EFECTIVO | PaymentMethod.TRANSFERENCIA;
  notes?: string;
  recordedBy: Types.ObjectId | string;
}

export const supplierMovementService = {
  create: (data: SupplierMovementData) => SupplierMovementModel.create(data),
};
