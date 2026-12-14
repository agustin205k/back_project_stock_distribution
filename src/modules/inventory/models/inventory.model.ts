import { Schema, model, type Types } from 'mongoose';

export type MovementType = 'ingreso' | 'egreso' | 'ajuste';
export type ArticleType = 'product' | 'container';

export interface IInventoryMovement {
  type: MovementType;
  articleType: ArticleType;
  article: Types.ObjectId;
  quantity: number;
  location: string;
  reason?: string;
  createdBy?: Types.ObjectId;
}

const inventoryMovementSchema = new Schema<IInventoryMovement>(
  {
    type: { type: String, enum: ['ingreso', 'egreso', 'ajuste'], required: true },
    articleType: { type: String, enum: ['product', 'container'], required: true },
    article: { type: Schema.Types.ObjectId, required: true, refPath: 'articleType' },
    quantity: { type: Number, required: true },
    location: { type: String, default: 'Planta' },
    reason: { type: String, trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

export const InventoryMovement = model<IInventoryMovement>(
  'InventoryMovement',
  inventoryMovementSchema,
);
