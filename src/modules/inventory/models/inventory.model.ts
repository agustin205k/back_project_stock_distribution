import { Schema, model, type Types } from 'mongoose';

export type MovementType = 'ingreso' | 'egreso' | 'ajuste';
export type ArticleType = 'product' | 'container' | 'supply';
/** Stock del envase afectado por el movimiento (solo para articleType 'container'). */
export type ContainerStockKind = 'vacio' | 'lleno' | 'camion';

const ARTICLE_MODELS: Record<ArticleType, string> = {
  product: 'Product',
  container: 'Container',
  supply: 'Supply',
};

export interface IInventoryMovement {
  type: MovementType;
  articleType: ArticleType;
  article: Types.ObjectId;
  stock?: ContainerStockKind;
  quantity: number;
  location: string;
  reason?: string;
  createdBy?: Types.ObjectId;
}

const inventoryMovementSchema = new Schema<IInventoryMovement>(
  {
    type: { type: String, enum: ['ingreso', 'egreso', 'ajuste'], required: true },
    articleType: { type: String, enum: Object.keys(ARTICLE_MODELS), required: true },
    article: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: function (this: IInventoryMovement) {
        return ARTICLE_MODELS[this.articleType];
      },
    },
    stock: { type: String, enum: ['vacio', 'lleno', 'camion'] },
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
