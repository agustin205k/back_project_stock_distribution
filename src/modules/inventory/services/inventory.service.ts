import type { Types } from 'mongoose';
import { InventoryMovement, type ArticleType, type MovementType } from '../models/inventory.model';

export interface MovementData {
  type: MovementType;
  articleType: ArticleType;
  article: Types.ObjectId | string;
  quantity: number;
  location?: string;
  reason?: string;
  createdBy?: Types.ObjectId | string;
}

export const inventoryService = {
  create: (data: MovementData) => InventoryMovement.create(data),
  list: () =>
    InventoryMovement.find()
      .populate('article')
      .sort({ createdAt: -1 })
      .limit(200),
};
