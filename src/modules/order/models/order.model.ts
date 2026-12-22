import { Schema, model, type Types } from 'mongoose';
import { OrderStatus } from '../../../shared/enums/orderStatus.enum';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';

export interface OrderItem {
  product: Types.ObjectId;
  /** Nombre y precio al momento del pedido: quedan aunque el producto cambie. */
  name: string;
  quantity: number;
  price: number;
}

export interface Order {
  client?: Types.ObjectId | null;
  /** Datos de los pedidos de la tienda web, que no tienen cliente registrado. */
  customerName?: string;
  customerPhone?: string;
  address?: string;
  lat?: number;
  lng?: number;
  /** De dónde vino: sin valor, lo cargó el administrador. */
  origin?: 'TIENDA_WEB';
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  paymentMethod?: PaymentMethod;
  note?: string;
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

const orderSchema = new Schema<Order>(
  {
    client: { type: Schema.Types.ObjectId, ref: 'Client', default: null },
    customerName: { type: String, trim: true },
    customerPhone: { type: String, trim: true },
    address: { type: String, trim: true },
    lat: { type: Number, min: -90, max: 90 },
    lng: { type: Number, min: -180, max: 180 },
    origin: { type: String, enum: ['TIENDA_WEB'] },
    items: { type: [orderItemSchema], required: true },
    total: { type: Number, required: true, min: 0 },
    status: { type: String, enum: Object.values(OrderStatus), default: OrderStatus.PENDIENTE },
    paymentMethod: { type: String, enum: Object.values(PaymentMethod) },
    note: { type: String, trim: true },
  },
  { timestamps: true },
);

orderSchema.index({ createdAt: -1 });

export const OrderModel = model<Order>('Order', orderSchema);
