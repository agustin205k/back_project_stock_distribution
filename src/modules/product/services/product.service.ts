import type { Types } from 'mongoose';
import { ProductCategory } from '../../../shared/enums/productCategory.enum';
import { Product } from '../models/product.model';

export interface ProductData {
  name: string;
  category?: ProductCategory;
  price: number;
  cost?: number;
  stock?: number;
  minStock?: number;
  container?: Types.ObjectId | string | null;
  visibleInStore?: boolean;
  active?: boolean;
}

export const productService = {
  create: (data: ProductData) => Product.create(data),
  list: () => Product.find().populate('container').sort({ name: 1 }),
  listPublic: () => Product.find({ active: true, visibleInStore: true }).sort({ category: 1, name: 1 }),
  findById: (id: string) => Product.findById(id).populate('container'),
  update: (id: string, data: Partial<ProductData>) =>
    Product.findByIdAndUpdate(id, data, { new: true, runValidators: true }).populate('container'),
  remove: (id: string) => Product.findByIdAndDelete(id),
};
