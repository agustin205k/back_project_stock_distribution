import type { Types } from 'mongoose';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import type { OrderItem } from '../models/order.model';
import { Sale } from '../models/sale.model';

export interface SalesSummary {
  tickets: number;
  sold: number;
  collected: number;
  onAccount: number;
}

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

  /** Resumen en pesos de las ventas desde `from` (incluido) hasta `to` (excluido). */
  async summaryBetween(from: Date, to: Date): Promise<SalesSummary> {
    const [summary] = await Sale.aggregate<SalesSummary>([
      { $match: { createdAt: { $gte: from, $lt: to } } },
      {
        $group: {
          _id: null,
          tickets: { $sum: 1 },
          sold: { $sum: '$total' },
          collected: { $sum: '$paid' },
          // Si el cliente pagó de más, lo que queda a cuenta no es negativo.
          onAccount: { $sum: { $max: [0, { $subtract: ['$total', '$paid'] }] } },
        },
      },
      {
        $project: {
          _id: 0,
          tickets: 1,
          sold: { $round: ['$sold', 2] },
          collected: { $round: ['$collected', 2] },
          onAccount: { $round: ['$onAccount', 2] },
        },
      },
    ]);
    return summary ?? { tickets: 0, sold: 0, collected: 0, onAccount: 0 };
  },

  list: () => Sale.find().populate('client').populate('items.product').sort({ createdAt: -1 }),
  findById: (id: string) => Sale.findById(id).populate('client').populate('items.product'),
};
