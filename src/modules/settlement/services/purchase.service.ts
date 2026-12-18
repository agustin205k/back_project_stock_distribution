import type { Types } from 'mongoose';
import { PurchaseModel } from '../models/purchase.model';
import type { PurchaseItem } from '../helpers/purchase.helpers';

export interface PurchaseData {
  supplier: Types.ObjectId | string;
  items: PurchaseItem[];
  totalCents: number;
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

  findById: (id: string) => PurchaseModel.findById(id).populate('supplier', 'name'),
};
