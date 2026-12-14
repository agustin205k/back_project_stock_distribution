import { Schema, model, type Types } from 'mongoose';

export interface IClient {
  name: string;
  phone?: string;
  address?: string;
  lat?: number;
  lng?: number;
  zone?: Types.ObjectId | null;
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
    zone: { type: Schema.Types.ObjectId, ref: 'Zone', default: null },
    creditLimit: { type: Number, default: 0, min: 0 },
    notes: { type: String, trim: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Client = model<IClient>('Client', clientSchema);
