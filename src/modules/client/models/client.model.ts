import { Schema, model, type Types } from 'mongoose';
import { DeliveryDay } from '../../../shared/enums/deliveryDay.enum';

export interface IClient {
  name: string;
  phone?: string;
  address?: string;
  lat?: number | null;
  lng?: number | null;
  /** Código IGN del municipio o comuna donde está el cliente. */
  municipality?: string | null;
  /** Código INDEC del departamento: sale del municipio (o de la ubicación si no tiene). */
  department?: string | null;
  /** Configuración de reparto (días) de su municipio. La asigna el servidor. */
  zone?: Types.ObjectId | null;
  /** Día de la semana en que se le reparte (uno solo). El reparto de ese día lo propone. */
  deliveryDay: DeliveryDay | null;
  creditLimit: number;
  notes?: string;
  active: boolean;
}

const clientSchema = new Schema<IClient>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    lat: { type: Number },
    lng: { type: Number },
    municipality: { type: String, default: null },
    department: { type: String, default: null },
    zone: { type: Schema.Types.ObjectId, ref: 'Zone', default: null },
    deliveryDay: { type: String, enum: [...Object.values(DeliveryDay), null], default: null },
    creditLimit: { type: Number, default: 0, min: 0 },
    notes: { type: String, trim: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Client = model<IClient>('Client', clientSchema);
