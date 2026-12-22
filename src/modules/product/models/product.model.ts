import { Schema, model, type Types } from 'mongoose';
import { ProductAsset } from '../../../shared/enums/productAsset.enum';
import { ProductCategory } from '../../../shared/enums/productCategory.enum';

export interface IPriceChange {
  price: number;
  previousPrice: number | null;
  changedAt: Date;
  changedBy?: Types.ObjectId | string | null;
}

export interface IProductImage {
  url: string;
  publicId: string;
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
  /** Dibujo del producto. Sin valor, el front lo deduce del nombre. */
  asset?: ProductAsset | null;
  image?: IProductImage | null;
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

const productImageSchema = new Schema<IProductImage>(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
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
    asset: { type: String, enum: [...Object.values(ProductAsset), null], default: null },
    // Imagen en Cloudinary. Solo la cambian los casos de uso, nunca el body directo.
    image: { type: productImageSchema, default: null },
    priceHistory: { type: [priceChangeSchema], default: [] },
  },
  { timestamps: true },
);

export const Product = model<IProduct>('Product', productSchema);
