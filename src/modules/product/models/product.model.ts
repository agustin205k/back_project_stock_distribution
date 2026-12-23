
import { model, Schema, type HydratedDocument } from "mongoose";
import { ProductAsset } from "../../../shared/enums/productAsset.enum";

interface Product {
  name: string;
  price: number;
  active: boolean;
  asset?: ProductAsset;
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
    asset: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 20,
      enum: Object.values(ProductAsset),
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
