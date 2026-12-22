import type { Types } from 'mongoose';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import type { OrderItem } from '../models/order.model';
import { Sale } from '../models/sale.model';
import { withProductNames } from './productNames.service';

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
  requestId?: string;
}

/** Datos de la venta que usa la caja. */
export interface RegisterSaleData {
  items: OrderItem[];
  total: number;
  paid: number;
  paymentMethod: PaymentMethod;
}

export const saleService = {
  create: async (data: SaleData) =>
    Sale.create({ ...data, items: await withProductNames(data.items) }),

  findByRequestId: (requestId: string) => Sale.findOne({ requestId }),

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
  /** Ventas hechas desde `from` (incluido) hasta `to` (excluido). */
  listBetween: (from: Date, to: Date) =>
    Sale.find({ createdAt: { $gte: from, $lt: to } })
      .select('items total paid paymentMethod')
      .lean<RegisterSaleData[]>(),

  /** Pesos vendidos desde `from` (incluido) hasta `to` (excluido). */
  async totalBetween(from: Date, to: Date) {
    const [result] = await Sale.aggregate<{ total: number }>([
      { $match: { createdAt: { $gte: from, $lt: to } } },
      { $group: { _id: null, total: { $sum: '$total' } } },
    ]);
    return result?.total ?? 0;
  },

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
