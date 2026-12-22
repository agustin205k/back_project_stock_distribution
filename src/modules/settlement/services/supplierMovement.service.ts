import { Types } from 'mongoose';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import type { MovementTotal } from '../helpers/supplierAccount.helpers';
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

  listBySupplier: (supplier: string) =>
    SupplierMovementModel.find({ supplier })
      .populate('purchase', 'invoiceNumber items.name items.quantity')
      .sort({ date: -1, _id: -1 })
      .limit(200),

  /** Pagos en efectivo del período. */
  async cashPaymentsCentsBetween(from: Date, to: Date) {
    const [result] = await SupplierMovementModel.aggregate<{ total: number }>([
      {
        $match: {
          type: 'pago',
          paymentMethod: PaymentMethod.EFECTIVO,
          date: { $gte: from, $lt: to },
        },
      },
      { $group: { _id: null, total: { $sum: '$amountCents' } } },
    ]);
    return result?.total ?? 0;
  },

  /** Total de cargos y de pagos, sumado en la base sobre todos los movimientos. */
  totalsBySupplier: (supplier: string) =>
    SupplierMovementModel.aggregate<MovementTotal>([
      // aggregate no convierte el id a ObjectId como sí lo hace find.
      { $match: { supplier: new Types.ObjectId(supplier) } },
      { $group: { _id: '$type', totalCents: { $sum: '$amountCents' } } },
      { $project: { _id: 0, type: '$_id', totalCents: 1 } },
    ]),
};
