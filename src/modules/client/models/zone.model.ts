import { Schema, model, type Types } from 'mongoose';
import { DeliveryDay } from '../../../shared/enums/deliveryDay.enum';

/**
 * Configuración de reparto de un municipio o comuna: qué días se reparte ahí.
 * Hay a lo sumo una por municipio y se crea sola la primera vez que se usa.
 * Las zonas sin `municipality` son las cargadas a mano antes de usar municipios.
 */
export interface IZone {
  name: string;
  /** Código IGN del municipio o comuna. */
  municipality?: string | null;
  /** Código INDEC del departamento de Tucumán. */
  department?: string | null;
  deliveryDays: DeliveryDay[];
  lat?: number;
  lng?: number;
  color?: string;
  active: boolean;
}

const zoneSchema = new Schema<IZone>(
  {
    name: { type: String, required: true, trim: true },
    municipality: { type: String, default: null },
    department: { type: String, default: null },
    deliveryDays: { type: [String], enum: Object.values(DeliveryDay), default: [] },
    lat: { type: Number },
    lng: { type: Number },
    color: { type: String, default: '#15618f' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// Un solo registro por municipio; las zonas viejas (sin municipio) no cuentan.
zoneSchema.index(
  { municipality: 1 },
  { unique: true, partialFilterExpression: { municipality: { $type: 'string' } } },
);

export type ZoneDocument = IZone & Types.ObjectId;

export const Zone = model<IZone>('Zone', zoneSchema);
