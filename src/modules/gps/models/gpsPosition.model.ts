import { model, Schema, type HydratedDocument, type Types } from "mongoose";

const LIFETIME_DAYS = 30;

interface GpsPosition {
  uniqueKey: string;
  lat: number;
  lng: number;
  precision?: number | null;
  speed?: number | null;
  recordedAt: Date;
  userId: Types.ObjectId;
}

const gpsPositionSchema = new Schema<GpsPosition>(
  {
    uniqueKey: { type: String, required: true, trim: true, maxlength: 500 },
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
    precision: { type: Number, min: 0, default: null },
    speed: { type: Number, min: 0, max: 400, default: null },
    recordedAt: { type: Date, required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

gpsPositionSchema.index({ uniqueKey: 1, recordedAt: 1 });

gpsPositionSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: LIFETIME_DAYS * 24 * 60 * 60 },
);

type GpsPositionDocument = HydratedDocument<GpsPosition>;

const GpsPositionModel = model<GpsPosition>(
  "GpsPosition",
  gpsPositionSchema,
  "posicionescamion",
);

export type { GpsPosition, GpsPositionDocument };
export { GpsPositionModel };
