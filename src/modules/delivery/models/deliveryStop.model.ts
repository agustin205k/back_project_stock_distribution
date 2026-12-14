import { Schema, model, type InferSchemaType, Types } from 'mongoose';
import { StopStatus } from '../../../shared/enums/stopStatus.enum';

const locationSchema = new Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  { _id: false },
);

const deliveryStopSchema = new Schema(
  {
    delivery: { type: Types.ObjectId, ref: 'Delivery', required: true },
    client: { type: Types.ObjectId, ref: 'Client', required: true },
    order: { type: Types.ObjectId, ref: 'Order' },
    sequence: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: Object.values(StopStatus),
      default: StopStatus.PENDIENTE,
    },
    arrivedAt: { type: Date },
    completedAt: { type: Date },
    location: { type: locationSchema },
  },
  { timestamps: true },
);

deliveryStopSchema.index({ delivery: 1, sequence: 1 });

export type DeliveryStop = InferSchemaType<typeof deliveryStopSchema>;
export const DeliveryStopModel = model('DeliveryStop', deliveryStopSchema);
