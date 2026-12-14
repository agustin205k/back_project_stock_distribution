import { Schema, model, type InferSchemaType, Types } from 'mongoose';

const containerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    capacityLabel: { type: String, required: true, trim: true },
    returnable: { type: Boolean, default: true },
    stockEmptyWarehouse: { type: Number, default: 0, min: 0 },
    stockInCirculation: { type: Number, default: 0, min: 0 },
    linkedProduct: { type: Types.ObjectId, ref: 'Product' },
  },
  { timestamps: true },
);

export type Container = InferSchemaType<typeof containerSchema>;
export const ContainerModel = model('Container', containerSchema);
