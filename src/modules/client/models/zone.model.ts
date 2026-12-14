import { Schema, model, type Types } from 'mongoose';
import { DeliveryDay } from '../../../shared/enums/deliveryDay.enum';

export interface IZone {
  name: string;
  deliveryDays: DeliveryDay[];
  lat?: number;
  lng?: number;
  color?: string;
  active: boolean;
}

const zoneSchema = new Schema<IZone>(
  {
    name: { type: String, required: true, trim: true },
    deliveryDays: { type: [String], enum: Object.values(DeliveryDay), default: [] },
    lat: { type: Number },
    lng: { type: Number },
    color: { type: String, default: '#15618f' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type ZoneDocument = IZone & Types.ObjectId;

export const Zone = model<IZone>('Zone', zoneSchema);
