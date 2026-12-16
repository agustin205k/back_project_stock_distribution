import { Schema, model, type Types } from 'mongoose';

export interface IGpsPosition {
  delivery: Types.ObjectId;
  lat: number;
  lng: number;
  speed?: number | null;
  at: Date;
}

const gpsPositionSchema = new Schema<IGpsPosition>(
  {
    delivery: { type: Schema.Types.ObjectId, ref: 'Delivery', required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    speed: { type: Number, min: 0, default: null },
    at: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

gpsPositionSchema.index({ delivery: 1, at: 1 });

export const GpsPosition = model<IGpsPosition>('GpsPosition', gpsPositionSchema);
