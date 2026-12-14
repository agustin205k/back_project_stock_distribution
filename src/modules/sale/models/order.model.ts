import { Schema, model, type InferSchemaType, Types } from 'mongoose';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { OrderStatus } from '../../../shared/enums/orderStatus.enum';

const orderItemSchema = new Schema(
  {
    product: { type: Types.ObjectId, ref: 'Product', required: true },
    qtyDelivered: { type: Number, required: true, min: 0 },
    qtyEmptyReturned: { type: Number, default: 0, min: 0 },
    unitPriceCents: { type: Number, required: true, min: 0 },
    subtotalCents: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    delivery: { type: Types.ObjectId, ref: 'Delivery', required: true },
    client: { type: Types.ObjectId, ref: 'Client', required: true },
    seller: { type: Types.ObjectId, ref: 'User', required: true },
    items: { type: [orderItemSchema], default: [] },
    paymentMethod: {
      type: String,
      enum: Object.values(PaymentMethod),
      required: true,
    },
    totalCents: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: Object.values(OrderStatus),
      default: OrderStatus.PENDIENTE,
    },
    notes: { type: String, trim: true },
  },
  { timestamps: true },
);

orderSchema.index({ delivery: 1 });
orderSchema.index({ client: 1 });
orderSchema.index({ createdAt: -1 });

export type Order = InferSchemaType<typeof orderSchema>;
export const OrderModel = model('Order', orderSchema);
