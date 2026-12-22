import type { Types } from 'mongoose';
import { ProductAsset } from '../../../shared/enums/productAsset.enum';
import { ProductCategory } from '../../../shared/enums/productCategory.enum';
import { Product, type IPriceChange, type IProductImage } from '../models/product.model';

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
  asset?: ProductAsset | null;
  image?: IProductImage | null;
}

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const productService = {
  create: (data: ProductData & { priceHistory?: IPriceChange[] }) => Product.create(data),
  list: () => Product.find().populate('container').sort({ name: 1 }),
  listPublic: () =>
    Product.find({ active: true, visibleInStore: true })
      .select('-priceHistory')
      .sort({ category: 1, name: 1 }),
  /** Productos activos por debajo de su stock mínimo. Con mínimo en 0 no se avisa. */
  listLowStock: () =>
    Product.find({ active: true, minStock: { $gt: 0 }, $expr: { $lt: ['$stock', '$minStock'] } })
      .select('name stock minStock')
      .sort({ name: 1 }),
  findById: (id: string) => Product.findById(id).populate('container'),

  /** Busca un producto con el mismo nombre (sin distinguir mayúsculas), excluyendo `excludeId`. */
  findByName: (name: string, excludeId?: string) =>
    Product.findOne({
      name: { $regex: `^${escapeRegex(name.trim())}$`, $options: 'i' },
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    }),

  update: (id: string, data: Partial<ProductData>, priceChange?: IPriceChange) =>
    Product.findByIdAndUpdate(
      id,
      priceChange ? { $set: data, $push: { priceHistory: priceChange } } : { $set: data },
      { returnDocument: 'after', runValidators: true },
    ).populate('container'),

  /** Suma unidades al stock de forma atómica. Devuelve null si el producto no existe. */
  addStock: (id: string, quantity: number) =>
    Product.findByIdAndUpdate(id, { $inc: { stock: quantity } }, { returnDocument: 'after' }),

  /** Descuenta unidades de forma atómica. Devuelve null si el producto no existe o no alcanza. */
  removeStock: (id: string, quantity: number) =>
    Product.findOneAndUpdate(
      { _id: id, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } },
      { returnDocument: 'after' },
    ),

  /**
   * Deja el stock en `value` solo si sigue valiendo `expected`; si otro movimiento lo cambió
   * en el medio devuelve null y no pisa nada.
   */
  setStock: (id: string, expected: number, value: number) =>
    Product.findOneAndUpdate(
      { _id: id, stock: expected },
      { $set: { stock: value } },
      { returnDocument: 'after' },
    ),

  remove: (id: string) => Product.findByIdAndDelete(id),
};
