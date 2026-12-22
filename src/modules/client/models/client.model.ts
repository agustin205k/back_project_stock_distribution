
import { model, Schema, type HydratedDocument } from "mongoose";

type Day =
  | "Lunes"
  | "Martes"
  | "Miércoles"
  | "Jueves"
  | "Viernes"
  | "Sábado"
  | "Domingo";

interface Client {
  name: string;
  phone: string;
  address: string;
  usualDay: Day;
  specialPrices: Map<string, number>;
  sodaContainers: number;
  containers12L: number;
  containers20L: number;
  naturalDispenser: number;
  hotColdDispenser: number;
  // Ubicación del domicilio (opcional). Los clientes anteriores no la
  // tienen: se leen como null.
  lat?: number | null;
  lng?: number | null;
  // Foto de la casa (Cloudinary). Opcional. El publicId no se devuelve en
  // las respuestas (select: false): sólo lo usa el servidor para borrar la
  // imagen anterior.
  photoUrl?: string | null;
  photoPublicId?: string | null;
}

const clientSchema = new Schema<Client>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      default: "",
      trim: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    usualDay: {
      type: String,
      enum: [
        "Lunes",
        "Martes",
        "Miércoles",
        "Jueves",
        "Viernes",
        "Sábado",
        "Domingo",
      ],
      required: true,
      default: "Martes",
    },
    specialPrices: {
      type: Map,
      of: Number,
      default: {},
    },
    sodaContainers: {
      type: Number,
      min: 0,
      default: 0,
    },
    containers12L: {
      type: Number,
      min: 0,
      default: 0,
    },
    containers20L: {
      type: Number,
      min: 0,
      default: 0,
    },
    naturalDispenser: {
      type: Number,
      min: 0,
      default: 0,
    },
    hotColdDispenser: {
      type: Number,
      min: 0,
      default: 0,
    },
    lat: {
      type: Number,
      min: -90,
      max: 90,
      default: null,
    },
    lng: {
      type: Number,
      min: -180,
      max: 180,
      default: null,
    },
    photoUrl: {
      type: String,
      default: null,
      trim: true,
    },
    photoPublicId: {
      type: String,
      default: null,
      trim: true,
      select: false,
    },
  },
  {
    timestamps: true,
  },
);

type ClientDocument = HydratedDocument<Client>;

const ClientModel = model<Client>("Client", clientSchema);

export type { Client, ClientDocument, Day };
export { ClientModel };
