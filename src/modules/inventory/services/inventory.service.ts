import type { Types } from 'mongoose';
import {
  InventoryMovement,
  type ArticleType,
  type ContainerStockKind,
  type MovementType,
} from '../models/inventory.model';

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

export const inventoryService = {
  create: (data: MovementData) => InventoryMovement.create(data),
  createMany: (data: MovementData[]) => InventoryMovement.insertMany(data),
  // Los movimientos de insumos (agua / gas) que quedaron de antes ya no se muestran.
  list: () =>
    InventoryMovement.find({ articleType: { $in: ['product', 'container'] } })
      .populate('article')
      .sort({ createdAt: -1 })
      .limit(200),
};
