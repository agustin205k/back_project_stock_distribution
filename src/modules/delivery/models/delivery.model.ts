import { Schema, model, type InferSchemaType, Types } from 'mongoose';
import { DeliveryDay } from '../../../shared/enums/deliveryDay.enum';
import { DeliveryStatus } from '../../../shared/enums/deliveryStatus.enum';

const truckLoadItemSchema = new Schema(
  {
    product: { type: Types.ObjectId, ref: 'Product', required: true },
    qtyLoaded: { type: Number, required: true, min: 0 },
    qtyReturnedFull: { type: Number, default: 0, min: 0 },
    qtySold: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const deliverySchema = new Schema(
  {
    date: { type: Date, required: true },
    day: {
      type: String,
      enum: Object.values(DeliveryDay),
      required: true,
    },
    driver: { type: Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: Object.values(DeliveryStatus),
      default: DeliveryStatus.PLANIFICADO,
    },
    truckLoad: { type: [truckLoadItemSchema], default: [] },
    startedAt: { type: Date },
    finishedAt: { type: Date },
    notes: { type: String, trim: true },
  },
  { timestamps: true },
);

deliverySchema.index({ date: 1 });
deliverySchema.index({ driver: 1, date: 1 });

export type Delivery = InferSchemaType<typeof deliverySchema>;
export const DeliveryModel = model('Delivery', deliverySchema);
