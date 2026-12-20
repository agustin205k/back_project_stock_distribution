import type { QueryFilter } from 'mongoose';
import {
  Container,
  type ContainerStockField,
  type ContainerType,
  type IContainer,
} from '../models/container.model';

export interface ContainerData {
  name: string;
  type?: ContainerType;
  capacityLiters: number;
  gasPerUnit?: number;
  emptyStock?: number;
  fullStock?: number;
  truckStock?: number;
  cost?: number;
  active?: boolean;
}

export type ContainerStockChanges = Partial<Record<ContainerStockField, number>>;

export const containerService = {
  create: (data: ContainerData) => Container.create(data),
  list: () => Container.find().sort({ name: 1 }),
  findById: (id: string) => Container.findById(id),
  update: (id: string, data: Partial<ContainerData>) =>
    Container.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true }),
  remove: (id: string) => Container.findByIdAndDelete(id),

  /**
   * Aplica incrementos/decrementos a los stocks del envase de forma atómica.
   * Solo actualiza si cada stock que se descuenta alcanza; si no, devuelve null.
   */
  moveStock: (id: string, changes: ContainerStockChanges) => {
    const filter: QueryFilter<IContainer> = { _id: id };
    for (const [field, delta] of Object.entries(changes)) {
      if (delta < 0) {
        filter[field as ContainerStockField] = { $gte: -delta };
      }
    }
    return Container.findOneAndUpdate(filter, { $inc: changes }, { returnDocument: 'after' });
  },
};
