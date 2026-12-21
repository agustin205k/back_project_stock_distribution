
import { model, Schema, type HydratedDocument } from "mongoose";

interface Product {
  name: string;
  price: number;
  active: boolean;
  imageUrl?: string;
  imagePublicId?: string;
}

const productSchema = new Schema<Product>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    active: {
      type: Boolean,
      required: true,
      default: true,
    },
    imageUrl: {
      type: String,
      trim: true,
    },
    imagePublicId: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

type ProductDocument = HydratedDocument<Product>;

const ProductModel = model<Product>("Product", productSchema);

export type { Product, ProductDocument };
export { ProductModel };
