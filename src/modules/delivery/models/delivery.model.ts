import { Schema, model, type Types } from 'mongoose';
import { DeliveryStatus } from '../../../shared/enums/deliveryStatus.enum';

export interface IDelivery {
  driver?: Types.ObjectId | null;
  date: Date;
  status: DeliveryStatus;
  vehicle?: string;
  notes?: string;
  distanceKm?: number;
}

const deliverySchema = new Schema<IDelivery>(
  {
    driver: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    date: { type: Date, default: Date.now },
    status: { type: String, enum: Object.values(DeliveryStatus), default: DeliveryStatus.PLANIFICADO },
    vehicle: { type: String, trim: true },
    notes: { type: String, trim: true },
    distanceKm: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true },
);

export const Delivery = model<IDelivery>('Delivery', deliverySchema);
