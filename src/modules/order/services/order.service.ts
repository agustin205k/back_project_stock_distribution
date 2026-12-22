import type { Types } from 'mongoose';
import type { OrderStatus } from '../../../shared/enums/orderStatus.enum';
import type { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { OrderModel, type Order, type OrderItem } from '../models/order.model';

/** Datos de quien pide desde la tienda web, sin cliente registrado. */
export type OrderCustomer = Pick<
  Order,
  'customerName' | 'customerPhone' | 'address' | 'lat' | 'lng' | 'origin'
>;

export interface OrderData extends OrderCustomer {
  client: Types.ObjectId | null;
  items: OrderItem[];
  total: number;
  paymentMethod: PaymentMethod;
  note?: string;
}

const CLIENT_FIELDS = 'name phone address';

export const orderService = {
  create: (data: OrderData) => OrderModel.create(data),
  list: () =>
    OrderModel.find().populate('client', CLIENT_FIELDS).sort({ createdAt: -1 }).limit(300),
  findById: (id: string) => OrderModel.findById(id),

  /** Cambia el estado solo si sigue en `from`: devuelve null si otro dispositivo lo cambió antes. */
  changeStatus: (id: string, from: OrderStatus, to: OrderStatus) =>
    OrderModel.findOneAndUpdate(
      { _id: id, status: from },
      { $set: { status: to } },
      { returnDocument: 'after' },
    ).populate('client', CLIENT_FIELDS),
};
