import { Schema, model, type Types } from 'mongoose';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import type { OrderItem } from './order.model';

export interface ISale {
  client: Types.ObjectId;
  items: OrderItem[];
  total: number;
  paid: number;
  paymentMethod: PaymentMethod;
  note?: string;
  createdBy?: Types.ObjectId;
  /** Clave del intento de guardado: evita que un reenvío cree otra venta. */
  requestId?: string;
}

const saleItemSchema = new Schema<OrderItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const saleSchema = new Schema<ISale>(
  {
    client: { type: Schema.Types.ObjectId, ref: 'Client', required: true },
    items: { type: [saleItemSchema], default: [] },
    total: { type: Number, required: true, min: 0 },
    paid: { type: Number, default: 0, min: 0 },
    paymentMethod: {
      type: String,
      enum: Object.values(PaymentMethod),
      default: PaymentMethod.EFECTIVO,
    },
    note: { type: String, trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    requestId: { type: String },
  },
  { timestamps: true },
);

// Solo cuentan las ventas con clave: las anteriores no la tienen.
saleSchema.index(
  { requestId: 1 },
  { unique: true, partialFilterExpression: { requestId: { $type: 'string' } } },
);

export const Sale = model<ISale>('Sale', saleSchema);
