import { BadRequestError, NotFoundError } from '../../../shared/errors/app.error';
import { containerService } from '../../product/services/container.service';
import { productService } from '../../product/services/product.service';
import { heldByItem, itemKey, summarizeContainers } from '../helpers/clientContainer.helpers';
import type { ContainerLossReason } from '../models/clientContainer.model';
import { clientService } from '../services/client.service';
import { clientContainerService } from '../services/clientContainer.service';

/** Un envase o un producto (por ejemplo un dispenser) en una visita: se manda uno de los dos. */
export interface ContainerVisitItem {
  container?: string | null;
  product?: string | null;
  delivered: number;
  returned: number;
  missing: number;
  missingReason?: ContainerLossReason | null;
  note?: string;
}

export interface ContainerVisitData {
  client: string;
  stop?: string | null;
  items: ContainerVisitItem[];
  recordedBy: string;
}

async function getClient(id: string) {
  const client = await clientService.findById(id);
  if (!client) {
    throw new NotFoundError('Cliente no encontrado');
  }
  return client;
}

/** Nombre del envase o producto del ítem; falla si no existe. */
async function itemName(item: ContainerVisitItem): Promise<string> {
  const found = item.product
    ? await productService.findById(item.product)
    : await containerService.findById(String(item.container));
  if (!found) {
    throw new BadRequestError(item.product ? 'Uno de los productos no existe' : 'Uno de los envases no existe');
  }
  return found.name;
}

export const clientContainerUseCases = {
  /** Envases y productos que el cliente tiene por devolver, y los que no volvieron. */
  async get(id: string) {
    const client = await getClient(id);
    const records = await clientContainerService.listByClient(id);
    return { clientId: String(client._id), name: client.name, ...summarizeContainers(records) };
  },

  /**
   * Registra los envases y productos de una visita. Lo devuelto y lo que no vuelve sale de lo
   * que el cliente ya tenía; lo que se le deja en la visita recién se devuelve en la próxima.
   */
  async registerVisit({ client, stop, items, recordedBy }: ContainerVisitData) {
    await getClient(client);
    const records = items.filter((item) => item.delivered + item.returned + item.missing > 0);
    if (records.length === 0) {
      throw new BadRequestError('Indicá al menos un envase o producto entregado, devuelto o no devuelto');
    }

    const held = heldByItem(await clientContainerService.listByClient(client));
    for (const item of records) {
      if (!item.container === !item.product) {
        throw new BadRequestError('Cada ítem es un envase o un producto');
      }
      const name = await itemName(item);
      if (item.missing > 0 && !item.missingReason) {
        throw new BadRequestError(`Indicá el motivo de los ${name} que no volvieron`);
      }
      const key = item.product ? itemKey('product', item.product) : itemKey('container', String(item.container));
      const has = held.get(key) ?? 0;
      if (item.returned + item.missing > has) {
        throw new BadRequestError(
          `El cliente tiene ${has} ${name}: no puede devolver ni perder ${item.returned + item.missing}`,
        );
      }
    }

    return clientContainerService.createMany(
      records.map((item) => ({
        client,
        container: item.product ? null : item.container,
        product: item.product ?? null,
        stop: stop ?? null,
        delivered: item.delivered,
        returned: item.returned,
        missing: item.missing,
        missingReason: item.missing > 0 ? item.missingReason : null,
        note: item.note,
        recordedBy,
      })),
    );
  },
};
