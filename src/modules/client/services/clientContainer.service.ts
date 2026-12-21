import { Container } from '../../product/models/container.model';
import { Product } from '../../product/models/product.model';
import type { ContainerRecord } from '../helpers/clientContainer.helpers';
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

type Named = { _id: unknown; name: string };

/** Nombre de cada id; los envases o productos borrados no aparecen. */
function namesById(docs: Named[]): Map<string, string> {
  return new Map(docs.map((doc) => [String(doc._id), doc.name]));
}

export const clientContainerService = {
  createMany: (records: ClientContainerData[]) => ClientContainer.insertMany(records),

  /**
   * Registros del cliente, del más viejo al más nuevo, con el nombre del envase o producto.
   * No usa populate: con un envase o producto borrado devolvería null y no se sabría qué era.
   */
  async listByClient(client: string): Promise<ContainerRecord[]> {
    const records = await ClientContainer.find({ client }).sort({ createdAt: 1 }).lean();
    const ids = (field: 'container' | 'product') => [
      ...new Set(records.flatMap((record) => (record[field] ? [String(record[field])] : []))),
    ];
    const [containerDocs, productDocs] = await Promise.all([
      Container.find({ _id: { $in: ids('container') } }, { name: 1 }).lean<Named[]>(),
      Product.find({ _id: { $in: ids('product') } }, { name: 1 }).lean<Named[]>(),
    ]);
    const containers = namesById(containerDocs);
    const products = namesById(productDocs);
    return records.map((record) => {
      const isProduct = !!record.product;
      const itemId = String(isProduct ? record.product : record.container);
      return {
        kind: isProduct ? 'product' : 'container',
        itemId,
        name: (isProduct ? products : containers).get(itemId) ?? null,
        delivered: record.delivered,
        returned: record.returned,
        missing: record.missing,
        missingReason: record.missingReason ?? null,
        note: record.note,
        createdAt: record.createdAt,
      };
    });
  },
};
