import { Schema, model, type Types } from 'mongoose';

export interface IContainer {
  name: string;
  type: 'soda' | 'bidon';
  capacityLiters: number;
  stock: number;
  cost: number;
  active: boolean;
}

const containerSchema = new Schema<IContainer>(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ['soda', 'bidon'], default: 'soda' },
    capacityLiters: { type: Number, required: true, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
    cost: { type: Number, default: 0, min: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type ContainerRef = Types.ObjectId;

export const Container = model<IContainer>('Container', containerSchema);
