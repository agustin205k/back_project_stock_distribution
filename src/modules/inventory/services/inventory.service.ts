import type { Types } from 'mongoose';
import {
  InventoryMovement,
  type ArticleType,
  type ContainerStockKind,
  type MovementType,
} from '../models/inventory.model';
import { Supply, type SupplyKind, type SupplyUnit } from '../models/supply.model';

export interface MovementData {
  type: MovementType;
  articleType: ArticleType;
  article: Types.ObjectId | string;
  stock?: ContainerStockKind;
  quantity: number;
  location?: string;
  reason?: string;
  createdBy?: Types.ObjectId | string;
}

export interface SupplyData {
  kind: SupplyKind;
  name: string;
  unit: SupplyUnit;
  stock?: number;
  minStock?: number;
}

export const inventoryService = {
  create: (data: MovementData) => InventoryMovement.create(data),
  createMany: (data: MovementData[]) => InventoryMovement.insertMany(data),
  list: () =>
    InventoryMovement.find()
      .populate('article')
      .sort({ createdAt: -1 })
      .limit(200),
};

export const supplyService = {
  list: () => Supply.find().sort({ kind: 1 }),
  findById: (id: string) => Supply.findById(id),
  /** Insumos por debajo de su stock mínimo. Con mínimo en 0 no se avisa. */
  listLowStock: () =>
    Supply.find({ minStock: { $gt: 0 }, $expr: { $lt: ['$stock', '$minStock'] } })
      .select('name stock minStock unit')
      .sort({ name: 1 }),
  findByKind: (kind: SupplyKind) => Supply.findOne({ kind }),
  create: (data: SupplyData) => Supply.create(data),
  update: (id: string, data: Partial<Pick<SupplyData, 'name' | 'minStock'>>) =>
    Supply.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true }),

  /**
   * Suma (delta > 0) o descuenta (delta < 0) stock de forma atómica.
   * Si se descuenta más de lo disponible devuelve null y no modifica nada.
   */
  adjustStock: (id: Types.ObjectId | string, delta: number) =>
    Supply.findOneAndUpdate(
      delta < 0 ? { _id: id, stock: { $gte: -delta } } : { _id: id },
      { $inc: { stock: delta } },
      { returnDocument: 'after' },
    ),
};
