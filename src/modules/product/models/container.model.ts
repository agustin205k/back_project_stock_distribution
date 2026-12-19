import { Schema, model, type Types } from 'mongoose';

export type ContainerType = 'soda' | 'bidon';
export type ContainerStockField = 'emptyStock' | 'fullStock' | 'truckStock';

export interface IContainer {
  name: string;
  type: ContainerType;
  capacityLiters: number;
  /** Kg de gas (CO2) que consume llenar una unidad. 0 si no lleva gas (ej. bidón de agua). */
  gasPerUnit: number;
  /** Envases vacíos en planta, listos para llenar. */
  emptyStock: number;
  /** Envases llenos en planta (almacén). */
  fullStock: number;
  /** Envases llenos cargados en el camión. */
  truckStock: number;
  cost: number;
  active: boolean;
}

const containerSchema = new Schema<IContainer>(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ['soda', 'bidon'], default: 'soda' },
    capacityLiters: { type: Number, required: true, min: 0 },
    gasPerUnit: { type: Number, default: 0, min: 0 },
    emptyStock: { type: Number, default: 0, min: 0 },
    fullStock: { type: Number, default: 0, min: 0 },
    truckStock: { type: Number, default: 0, min: 0 },
    cost: { type: Number, default: 0, min: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type ContainerRef = Types.ObjectId;

export const Container = model<IContainer>('Container', containerSchema);
