import { Schema, model, type Types } from 'mongoose';
import { OrderStatus } from '../../../shared/enums/orderStatus.enum';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';

export interface OrderItem {
  product: Types.ObjectId;
  /** Nombre del producto al momento de la venta: queda aunque después se borre el producto. */
  name?: string;
  quantity: number;
  price: number;
}

export interface IOrder {
  client?: Types.ObjectId | null;
  customerName?: string;
  customerPhone?: string;
  address?: string;
  lat?: number;
  lng?: number;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  origin?: string;
  paymentMethod?: PaymentMethod;
  note?: string;
  deliveryDate?: Date;
}

const orderItemSchema = new Schema<OrderItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const orderSchema = new Schema<IOrder>(
  {
    client: { type: Schema.Types.ObjectId, ref: 'Client', default: null },
    customerName: { type: String, trim: true },
    customerPhone: { type: String, trim: true },
    address: { type: String, trim: true },
    lat: { type: Number, min: -90, max: 90 },
    lng: { type: Number, min: -180, max: 180 },
    items: { type: [orderItemSchema], default: [] },
    total: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: Object.values(OrderStatus), default: OrderStatus.PENDIENTE },
    origin: { type: String, trim: true },
    paymentMethod: { type: String, enum: Object.values(PaymentMethod) },
    note: { type: String, trim: true },
    deliveryDate: { type: Date },
  },
  { timestamps: true },
);

export const Order = model<IOrder>('Order', orderSchema);
