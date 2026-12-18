import type { Types } from 'mongoose';
import { OrderStatus } from '../../../shared/enums/orderStatus.enum';
import type { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { Order, type OrderItem } from '../models/order.model';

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
  create: (data: OrderData) => {
    const total = data.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    return Order.create({ ...data, total });
  },
  list: () => Order.find().populate('client').populate('items.product').sort({ createdAt: -1 }),
  findById: (id: string) =>
    Order.findById(id).populate('client').populate('items.product'),
  updateStatus: (id: string, status: OrderStatus) =>
    Order.findByIdAndUpdate(id, { status }, { new: true, runValidators: true }),
  updatePhone: (id: string, customerPhone: string) =>
    Order.findByIdAndUpdate(id, { customerPhone }, { new: true, runValidators: true }),
  remove: (id: string) => Order.findByIdAndDelete(id),
};
