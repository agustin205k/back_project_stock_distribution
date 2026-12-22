import { model, Schema, type HydratedDocument, type Types } from "mongoose";

// Los puntos de GPS viejos se borran solos: sólo sirven para ver el
// recorrido del reparto en curso.
const LIFETIME_DAYS = 30;

interface GpsPosition {
  // Clave única del reparto activo al que pertenece la posición.
  uniqueKey: string;
  lat: number;
  lng: number;
  // Precisión de la señal, en metros.
  precision?: number | null;
  // Velocidad, en km/h.
  speed?: number | null;
  // Momento en que el dispositivo tomó la señal.
  recordedAt: Date;
  // Quién envió la posición (usuario del token).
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

// Consulta del recorrido de un reparto, en orden de tiempo.
gpsPositionSchema.index({ uniqueKey: 1, recordedAt: 1 });

// Borrado automático de puntos viejos.
gpsPositionSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: LIFETIME_DAYS * 24 * 60 * 60 },
);

type GpsPositionDocument = HydratedDocument<GpsPosition>;

// El tercer argumento fija el nombre de la colección en MongoDB.
const GpsPositionModel = model<GpsPosition>(
  "GpsPosition",
  gpsPositionSchema,
  "posicionescamion",
);

export type { GpsPosition, GpsPositionDocument };
export { GpsPositionModel };
