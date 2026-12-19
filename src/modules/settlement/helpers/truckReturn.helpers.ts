import { BadRequestError } from '../../../shared/errors/app.error';

/** Conteo de lo que volvió en el camión para un envase. */
export interface TruckReturnInput {
  container: string;
  full: number;
  empty: number;
}

export interface TruckContainer {
  id: string;
  name: string;
  truckStock: number;
}

export interface TruckReturn {
  container: string;
  name: string;
  loaded: number;
  returnedFull: number;
  returnedEmpty: number;
  /** Cargados menos llenos devueltos. */
  sold: number;
  /** Unidades que figuran en las ventas registradas. */
  registered: number;
  /** Vendidos menos registrados: positivo si falta mercadería sin venta anotada. */
  missing: number;
}

/** Unidades vendidas de cada envase según las ventas registradas. */
export function countRegisteredUnits(
  sales: Array<{ items: Array<{ product: unknown; quantity: number }> }>,
  containerByProduct: Map<string, string>,
): Map<string, number> {
  const units = new Map<string, number>();
  for (const { product, quantity } of sales.flatMap((sale) => sale.items)) {
    const container = containerByProduct.get(String(product));
    if (container) units.set(container, (units.get(container) ?? 0) + quantity);
  }
  return units;
}

/** Compara lo que salió con lo que volvió. Todo envase que está en el camión se tiene que contar. */
export function buildTruckReturns(
  containers: TruckContainer[],
  inputs: TruckReturnInput[],
  registeredUnits: Map<string, number>,
): TruckReturn[] {
  const byId = new Map(containers.map((container) => [container.id, container]));
  const counted = new Set<string>();

  const returns = inputs.map(({ container: rawId, full, empty }) => {
    const id = rawId.toLowerCase();
    const container = byId.get(id);
    if (!container) {
      throw new BadRequestError('Uno de los envases no existe');
    }
    if (counted.has(id)) {
      throw new BadRequestError(`${container.name} está repetido en el conteo`);
    }
    counted.add(id);
    if (full > container.truckStock) {
      throw new BadRequestError(
        `Volvieron más llenos de ${container.name} que los cargados: ${container.truckStock}`,
      );
    }
    const sold = container.truckStock - full;
    const registered = registeredUnits.get(id) ?? 0;
    return {
      container: id,
      name: container.name,
      loaded: container.truckStock,
      returnedFull: full,
      returnedEmpty: empty,
      sold,
      registered,
      missing: sold - registered,
    };
  });

  const notCounted = containers.filter((c) => c.truckStock > 0 && !counted.has(c.id));
  if (notCounted.length > 0) {
    throw new BadRequestError(
      `Falta contar lo que volvió de: ${notCounted.map((c) => c.name).join(', ')}`,
    );
  }
  return returns;
}
