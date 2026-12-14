import { Schema, model, type Types } from 'mongoose';

export interface IGpsPosition {
  delivery: Types.ObjectId;
  lat: number;
  lng: number;
  at: Date;
}

const gpsPositionSchema = new Schema<IGpsPosition>(
  {
    delivery: { type: Schema.Types.ObjectId, ref: 'Delivery', required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    at: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const GpsPosition = model<IGpsPosition>('GpsPosition', gpsPositionSchema);
