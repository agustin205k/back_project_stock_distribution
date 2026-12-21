import type { Types } from 'mongoose';
import { OrderStatus } from '../../../shared/enums/orderStatus.enum';
import type { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { Order, type OrderItem } from '../models/order.model';
import { withProductNames } from './productNames.service';

export interface OrderData {
  client?: Types.ObjectId | string | null;
  customerName?: string;
  customerPhone?: string;
  address?: string;
  items: OrderItem[];
  total?: number;
  status?: OrderStatus;
  origin?: string;
  paymentMethod?: PaymentMethod;
  note?: string;
  deliveryDate?: Date;
}

export const orderService = {
  create: async (data: OrderData) => {
    const total = data.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    return Order.create({ ...data, items: await withProductNames(data.items), total });
  },
  list: () => Order.find().populate('client').populate('items.product').sort({ createdAt: -1 }),
  findById: (id: string) =>
    Order.findById(id).populate('client').populate('items.product'),
  countByStatus: (status: OrderStatus) => Order.countDocuments({ status }),
  updateStatus: (id: string, status: OrderStatus) =>
    Order.findByIdAndUpdate(id, { status }, { returnDocument: 'after', runValidators: true }),
  setClient: (id: string, client: string) =>
    Order.findByIdAndUpdate(id, { client }, { returnDocument: 'after', runValidators: true })
      .populate('client')
      .populate('items.product'),
  remove: (id: string) => Order.findByIdAndDelete(id),
};
