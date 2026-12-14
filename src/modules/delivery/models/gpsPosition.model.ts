import { Schema, model, type InferSchemaType, Types } from 'mongoose';

const gpsPositionSchema = new Schema(
  {
    delivery: { type: Types.ObjectId, ref: 'Delivery', required: true },
    user: { type: Types.ObjectId, ref: 'User', required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    accuracy: { type: Number, min: 0 },
    recordedAt: { type: Date, default: Date.now, required: true },
  },
  { timestamps: true },
);

gpsPositionSchema.index({ delivery: 1, recordedAt: 1 });

export type GpsPosition = InferSchemaType<typeof gpsPositionSchema>;
export const GpsPositionModel = model('GpsPosition', gpsPositionSchema);
