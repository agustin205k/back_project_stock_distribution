import { Schema, model, type Types } from 'mongoose';
import { ProductCategory } from '../../../shared/enums/productCategory.enum';

export interface IPriceChange {
  price: number;
  previousPrice: number | null;
  changedAt: Date;
  changedBy?: Types.ObjectId | string | null;
}

export interface IProduct {
  name: string;
  category: ProductCategory;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  container?: Types.ObjectId | null;
  visibleInStore: boolean;
  active: boolean;
  priceHistory: IPriceChange[];
}

const priceChangeSchema = new Schema<IPriceChange>(
  {
    price: { type: Number, required: true, min: 0 },
    previousPrice: { type: Number, default: null },
    changedAt: { type: Date, default: Date.now },
    changedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { _id: false },
);

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, enum: Object.values(ProductCategory), default: ProductCategory.OTRO },
    price: { type: Number, required: true, min: 0 },
    cost: { type: Number, default: 0, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
    minStock: { type: Number, default: 0, min: 0 },
    container: { type: Schema.Types.ObjectId, ref: 'Container', default: null },
    visibleInStore: { type: Boolean, default: true },
    active: { type: Boolean, default: true },
    priceHistory: { type: [priceChangeSchema], default: [] },
  },
  { timestamps: true },
);

export const Product = model<IProduct>('Product', productSchema);
