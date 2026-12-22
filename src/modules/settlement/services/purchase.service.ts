import mongoose, { type Types } from 'mongoose';
import { PurchaseModel } from '../models/purchase.model';
import type { PurchaseItem } from '../helpers/purchase.helpers';

export interface PurchaseData {
  supplier: Types.ObjectId | string;
  items: PurchaseItem[];
  totalCents: number;
  invoiceNumber?: string;
  notes?: string;
  recordedBy: Types.ObjectId | string;
}

export const purchaseService = {
  create: (data: PurchaseData) => PurchaseModel.create(data),

  list: (supplier?: string) =>
    PurchaseModel.find(supplier ? { supplier } : {})
      .populate('supplier', 'name')
      .sort({ date: -1 })
      .limit(200),

  /** Centavos comprados en el período. */
  async totalCentsBetween(from: Date, to: Date) {
    const [result] = await PurchaseModel.aggregate<{ total: number }>([
      { $match: { date: { $gte: from, $lt: to } } },
      { $group: { _id: null, total: { $sum: '$totalCents' } } },
    ]);
    return result?.total ?? 0;
  },

  findById: (id: string) => PurchaseModel.findById(id).populate('supplier', 'name'),

  /**
   * Ejecuta `work` en una transacción: si algo falla, no queda nada guardado a medias.
   * Los servicios de otros módulos se suman solos por `transactionAsyncLocalStorage`.
   */
  inTransaction: <T>(work: () => Promise<T>): Promise<T> =>
    mongoose.connection.transaction(work) as Promise<T>,
};
