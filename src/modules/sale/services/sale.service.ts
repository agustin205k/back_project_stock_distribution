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
  findById: (id: string) => Sale.findById(id).populate('client').populate('items.product'),
};
