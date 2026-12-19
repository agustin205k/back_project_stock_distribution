import { Schema, model, type Types } from 'mongoose';
import { StopStatus } from '../../../shared/enums/stopStatus.enum';

export interface IDeliveryStop {
  delivery: Types.ObjectId;
  client: Types.ObjectId;
  order?: Types.ObjectId | null;
  status: StopStatus;
  orderIndex: number;
  notes?: string;
  visitedAt?: Date | null;
  deferredAt?: Date | null;
}

const deliveryStopSchema = new Schema<IDeliveryStop>(
  {
    delivery: { type: Schema.Types.ObjectId, ref: 'Delivery', required: true },
    client: { type: Schema.Types.ObjectId, ref: 'Client', required: true },
    order: { type: Schema.Types.ObjectId, ref: 'Order', default: null },
    status: { type: String, enum: Object.values(StopStatus), default: StopStatus.PENDIENTE },
    orderIndex: { type: Number, default: 0 },
    notes: { type: String, trim: true },
    visitedAt: { type: Date, default: null },
    deferredAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const DeliveryStop = model<IDeliveryStop>('DeliveryStop', deliveryStopSchema);
