import { ConflictError } from '../../../shared/errors/app.error';
import { inventoryService, type MovementData } from '../../inventory/services/inventory.service';
import { containerService } from '../../product/services/container.service';
import { productService } from '../../product/services/product.service';
import {
  buildTruckReturns,
  countRegisteredUnits,
  type TruckReturn,
  type TruckReturnInput,
} from '../helpers/truckReturn.helpers';

type SaleItems = Parameters<typeof countRegisteredUnits>[0];

async function listTruckContainers() {
  const containers = await containerService.list();
  return containers.map(({ _id, name, truckStock }) => ({ id: String(_id), name, truckStock }));
}

export const truckReturnUseCases = {
  /** Envases llenos que están ahora en el camión. */
  async listLoaded() {
    return (await listTruckContainers()).filter((container) => container.truckStock > 0);
  },

  /** Controla el conteo del camión contra lo cargado y lo vendido, sin guardar nada. */
  async review(inputs: TruckReturnInput[], sales: SaleItems) {
    const [containers, products] = await Promise.all([listTruckContainers(), productService.list()]);
    const containerByProduct = new Map<string, string>();
    for (const product of products) {
      // `list` trae el envase completo (populate), no solo su id.
      const container = product.container as { _id?: unknown } | null | undefined;
      if (container?._id) containerByProduct.set(String(product._id), String(container._id));
    }
    return buildTruckReturns(containers, inputs, countRegisteredUnits(sales, containerByProduct));
  },

  /** Los llenos vuelven al almacén, entran los vacíos y el camión queda en cero. */
  async apply(returns: TruckReturn[], createdBy: string) {
    // En serie: MongoDB no admite operaciones en paralelo dentro de una transacción.
    for (const { container, name, loaded, returnedFull, returnedEmpty, sold } of returns) {
      const updated = await containerService.moveStock(container, {
        truckStock: -loaded,
        fullStock: returnedFull,
        emptyStock: returnedEmpty,
      });
      if (!updated) {
        throw new ConflictError(`El stock de ${name} cambió mientras se cerraba la caja`);
      }

      const base = { articleType: 'container' as const, article: container, createdBy };
      const full = { ...base, quantity: returnedFull, reason: 'Llenos que volvieron del reparto' };
      const movements: MovementData[] = [
        { ...full, type: 'egreso', stock: 'camion', location: 'Camión' },
        { ...full, type: 'ingreso', stock: 'lleno' },
        {
          ...base,
          type: 'egreso',
          stock: 'camion',
          location: 'Camión',
          quantity: sold,
          reason: 'Vendidos en el reparto',
        },
        {
          ...base,
          type: 'ingreso',
          stock: 'vacio',
          quantity: returnedEmpty,
          reason: 'Vacíos que volvieron del reparto',
        },
      ];
      const real = movements.filter((movement) => movement.quantity > 0);
      if (real.length > 0) await inventoryService.createMany(real);
    }
  },
};
