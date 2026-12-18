import { Schema, model } from 'mongoose';

/** Insumos que se consumen al llenar envases. */
export type SupplyKind = 'agua' | 'gas';
export type SupplyUnit = 'litros' | 'kg';

export const SUPPLY_UNITS: Record<SupplyKind, SupplyUnit> = {
  agua: 'litros',
  gas: 'kg',
};

export interface ISupply {
  kind: SupplyKind;
  name: string;
  unit: SupplyUnit;
  stock: number;
  minStock: number;
}

const supplySchema = new Schema<ISupply>(
  {
    kind: { type: String, enum: Object.keys(SUPPLY_UNITS), required: true, unique: true },
    name: { type: String, required: true, trim: true },
    unit: { type: String, enum: Object.values(SUPPLY_UNITS), required: true },
    stock: { type: Number, default: 0, min: 0 },
    minStock: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

export const Supply = model<ISupply>('Supply', supplySchema);
