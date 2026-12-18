import type { Types } from 'mongoose';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import type { OrderItem } from '../models/order.model';
import { Sale } from '../models/sale.model';

export interface SaleData {
  client: Types.ObjectId | string;
  items: OrderItem[];
  total: number;
  paid?: number;
  paymentMethod?: PaymentMethod;
  note?: string;
  createdBy?: Types.ObjectId | string;
}

export const saleService = {
  create: (data: SaleData) => Sale.create(data),
  list: () => Sale.find().populate('client').populate('items.product').sort({ createdAt: -1 }),
  /** Solo los datos de la venta que usa la cuenta corriente del cliente. */
  listByClient: (client: string) =>
    Sale.find({ client })
      .select('total paid note createdAt')
      .lean<Array<{ _id: Types.ObjectId; total: number; paid: number; note?: string; createdAt: Date }>>(),

  /** Lo que quedó sin pagar de las ventas de cada cliente, sumado en la base. */
  balancesByClient: () =>
    Sale.aggregate<{ client: Types.ObjectId; balance: number }>([
      { $group: { _id: '$client', balance: { $sum: { $subtract: ['$total', '$paid'] } } } },
      { $project: { _id: 0, client: '$_id', balance: 1 } },
    ]),

  findById: (id: string) => Sale.findById(id).populate('client').populate('items.product'),
};
