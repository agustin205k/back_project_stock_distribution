import { Schema, model, type Types } from 'mongoose';
import { ProductCategory } from '../../../shared/enums/productCategory.enum';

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
}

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
  },
  { timestamps: true },
);

export const Product = model<IProduct>('Product', productSchema);
