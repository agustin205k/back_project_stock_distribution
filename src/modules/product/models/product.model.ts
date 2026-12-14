import { Schema, model, type InferSchemaType, Types } from 'mongoose';
import { ProductCategory } from '../../../shared/enums/productCategory.enum';

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: Object.values(ProductCategory),
      required: true,
    },
    presentation: { type: String, required: true, trim: true },
    unitPriceCents: { type: Number, required: true, min: 0 },
    isReturnable: { type: Boolean, default: false },
    containerType: { type: Types.ObjectId, ref: 'Container' },
    stockWarehouseUnits: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

productSchema.index({ name: 1, presentation: 1 });
productSchema.index({ category: 1 });
productSchema.index({ isActive: 1 });

export type Product = InferSchemaType<typeof productSchema>;
export const ProductModel = model('Product', productSchema);
