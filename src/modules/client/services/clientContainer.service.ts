import { ClientContainer, type ContainerLossReason } from '../models/clientContainer.model';

export interface ClientContainerData {
  client: string;
  container?: string | null;
  product?: string | null;
  stop?: string | null;
  delivered: number;
  returned: number;
  missing: number;
  missingReason?: ContainerLossReason | null;
  note?: string;
  recordedBy: string;
}

export const clientContainerService = {
  createMany: (records: ClientContainerData[]) => ClientContainer.insertMany(records),
  /** Registros del cliente, del más viejo al más nuevo, con el nombre del envase o producto. */
  listByClient: (client: string) =>
    ClientContainer.find({ client })
      .populate('container', 'name')
      .populate('product', 'name')
      .sort({ createdAt: 1 }),
};
