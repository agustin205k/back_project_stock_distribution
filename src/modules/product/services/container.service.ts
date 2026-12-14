import { Container } from '../models/container.model';

export interface ContainerData {
  name: string;
  type?: 'soda' | 'bidon';
  capacityLiters: number;
  stock?: number;
  cost?: number;
  active?: boolean;
}

export const containerService = {
  create: (data: ContainerData) => Container.create(data),
  list: () => Container.find().sort({ name: 1 }),
  findById: (id: string) => Container.findById(id),
  update: (id: string, data: Partial<ContainerData>) =>
    Container.findByIdAndUpdate(id, data, { new: true, runValidators: true }),
  remove: (id: string) => Container.findByIdAndDelete(id),
};
