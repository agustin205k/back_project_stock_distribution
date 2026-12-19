import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import type { ClientBalance } from '../helpers/clientAccount.helpers';
import {
  ClientMovement,
  type ClientMovementType,
  type ClientPaymentMethod,
} from '../models/clientMovement.model';

export interface ClientMovementData {
  client: string;
  type: ClientMovementType;
  amount: number;
  paymentMethod?: ClientPaymentMethod;
  note?: string;
  recordedBy: string;
}

export const clientMovementService = {
  create: (data: ClientMovementData) => ClientMovement.create(data),
  listByClient: (client: string) => ClientMovement.find({ client }),

  /** Pesos cobrados en efectivo desde `from` (incluido) hasta `to` (excluido). */
  async cashPaymentsBetween(from: Date, to: Date) {
    const [result] = await ClientMovement.aggregate<{ total: number }>([
      {
        $match: {
          type: 'pago',
          paymentMethod: PaymentMethod.EFECTIVO,
          createdAt: { $gte: from, $lt: to },
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    return result?.total ?? 0;
  },

  /** Cargos menos pagos de cada cliente, sumado en la base. */
  balancesByClient: () =>
    ClientMovement.aggregate<ClientBalance>([
      {
        $group: {
          _id: '$client',
          balance: {
            $sum: { $cond: [{ $eq: ['$type', 'cargo'] }, '$amount', { $multiply: ['$amount', -1] }] },
          },
        },
      },
      { $project: { _id: 0, client: '$_id', balance: 1 } },
    ]),
};
