import type { Types } from 'mongoose';
import { BadRequestError, ConflictError, NotFoundError } from '../../../shared/errors/app.error';
import { containerService } from '../../product/services/container.service';
import { productService } from '../../product/services/product.service';
import { calculateFillingConsumption } from '../helpers/inventory.helpers';
import type { MovementType } from '../models/inventory.model';
import { SUPPLY_UNITS, type SupplyKind } from '../models/supply.model';
import {
  inventoryService,
  supplyService,
  type MovementData,
} from '../services/inventory.service';

type UserId = Types.ObjectId | string | undefined;

export type TruckAction = 'cargar' | 'descargar';

export interface ProductMovementInput {
  type: MovementType;
  article: string;
  /** Ingreso y egreso: unidades a sumar o restar. Ajuste: stock contado. */
  quantity: number;
  reason?: string;
  createdBy?: UserId;
}

const DEFAULT_SUPPLY_NAMES: Record<SupplyKind, string> = {
  agua: 'Agua',
  gas: 'Gas (CO2)',
};

async function getContainer(id: string) {
  const container = await containerService.findById(id);
  if (!container) {
    throw new NotFoundError('Envase no encontrado');
  }
  return container;
}

async function getSupply(id: string) {
  const supply = await supplyService.findById(id);
  if (!supply) {
    throw new NotFoundError('Insumo no encontrado');
  }
  return supply;
}

export const inventoryUseCases = {
  list: () => inventoryService.list(),
  /**
   * Movimiento manual de un producto. Ingreso suma, egreso resta (sin dejar el stock negativo)
   * y ajuste deja el stock en lo contado. En el historial, el ajuste guarda la diferencia.
   */
  async createProductMovement({ type, article, quantity, reason, createdBy }: ProductMovementInput) {
    const product = await productService.findById(article);
    if (!product) {
      throw new NotFoundError('Producto no encontrado');
    }

    let updated;
    let recorded = quantity;
    if (type === 'ingreso') {
      updated = await productService.addStock(article, quantity);
    } else if (type === 'egreso') {
      updated = await productService.removeStock(article, quantity);
      if (!updated) {
        throw new BadRequestError(
          `Stock insuficiente de ${product.name}: hay ${product.stock} y se quieren sacar ${quantity}`,
        );
      }
    } else {
      recorded = quantity - product.stock;
      if (recorded === 0) {
        throw new BadRequestError(`El stock de ${product.name} ya es ${quantity}`);
      }
      updated = await productService.setStock(article, product.stock, quantity);
      if (!updated) {
        throw new ConflictError(`El stock de ${product.name} cambió mientras se ajustaba, reintentá`);
      }
    }
    if (!updated) {
      throw new NotFoundError('Producto no encontrado');
    }

    return inventoryService.create({
      type,
      articleType: 'product',
      article,
      quantity: recorded,
      reason:
        reason?.trim() ||
        (type === 'ajuste' ? `Conteo: ${quantity} (antes ${product.stock})` : undefined),
      createdBy,
    });
  },

  // ---------- Insumos (agua / gas) ----------

  listSupplies: () => supplyService.list(),

  async createSupply(data: { kind: SupplyKind; name?: string; stock?: number; minStock?: number }) {
    return supplyService.create({
      kind: data.kind,
      name: data.name?.trim() || DEFAULT_SUPPLY_NAMES[data.kind],
      unit: SUPPLY_UNITS[data.kind],
      stock: data.stock,
      minStock: data.minStock,
    });
  },

  async updateSupply(id: string, data: { name?: string; minStock?: number }) {
    const supply = await supplyService.update(id, { name: data.name, minStock: data.minStock });
    if (!supply) {
      throw new NotFoundError('Insumo no encontrado');
    }
    return supply;
  },

  /** Ingreso de agua o gas (compra / recarga). */
  async loadSupply(id: string, quantity: number, reason: string | undefined, createdBy: UserId) {
    await getSupply(id);
    const supply = await supplyService.adjustStock(id, quantity);
    if (!supply) {
      throw new NotFoundError('Insumo no encontrado');
    }
    await inventoryService.create({
      type: 'ingreso',
      articleType: 'supply',
      article: supply._id,
      quantity,
      reason: reason || `Carga de ${supply.name.toLowerCase()}`,
      createdBy,
    });
    return supply;
  },

  // ---------- Envases ----------

  /** Registro de envases vacíos que ingresan a planta (compra, devolución de clientes, etc.). */
  async registerEmpty(id: string, quantity: number, reason: string | undefined, createdBy: UserId) {
    await getContainer(id);
    const container = await containerService.moveStock(id, { emptyStock: quantity });
    if (!container) {
      throw new NotFoundError('Envase no encontrado');
    }
    await inventoryService.create({
      type: 'ingreso',
      articleType: 'container',
      article: container._id,
      stock: 'vacio',
      quantity,
      reason: reason || 'Ingreso de envases vacíos',
      createdBy,
    });
    return container;
  },

  /**
   * Llenado de envases: pasa unidades de vacíos a llenos y descuenta
   * el agua (capacidad x cantidad) y el gas (gasPerUnit x cantidad) usados.
   */
  async fill(id: string, quantity: number, createdBy: UserId) {
    const container = await getContainer(id);
    if (!container.active) {
      throw new BadRequestError('El envase está inactivo');
    }
    if (container.emptyStock < quantity) {
      throw new BadRequestError(
        `Envases vacíos insuficientes: hay ${container.emptyStock} y se quieren llenar ${quantity}`,
      );
    }

    const consumption = calculateFillingConsumption(container, quantity);
    const [water, gas] = await Promise.all([
      supplyService.findByKind('agua'),
      supplyService.findByKind('gas'),
    ]);

    if (consumption.water > 0) {
      if (!water) throw new BadRequestError('Primero registrá el insumo agua');
      if (water.stock < consumption.water) {
        throw new BadRequestError(
          `Agua insuficiente: se necesitan ${consumption.water} ${water.unit} y hay ${water.stock}`,
        );
      }
    }
    if (consumption.gas > 0) {
      if (!gas) throw new BadRequestError('Primero registrá el insumo gas');
      if (gas.stock < consumption.gas) {
        throw new BadRequestError(
          `Gas insuficiente: se necesitan ${consumption.gas} ${gas.unit} y hay ${gas.stock}`,
        );
      }
    }

    // Descuentos atómicos; si alguno falla (otro llenado simultáneo) se revierten los anteriores.
    const rollbacks: Array<() => Promise<unknown>> = [];
    const rollback = () => Promise.all(rollbacks.map((undo) => undo()));

    if (consumption.water > 0 && water) {
      const updated = await supplyService.adjustStock(water._id, -consumption.water);
      if (!updated) throw new BadRequestError('Agua insuficiente para el llenado');
      rollbacks.push(() => supplyService.adjustStock(water._id, consumption.water));
    }

    if (consumption.gas > 0 && gas) {
      const updated = await supplyService.adjustStock(gas._id, -consumption.gas);
      if (!updated) {
        await rollback();
        throw new BadRequestError('Gas insuficiente para el llenado');
      }
      rollbacks.push(() => supplyService.adjustStock(gas._id, consumption.gas));
    }

    const updatedContainer = await containerService.moveStock(id, {
      emptyStock: -quantity,
      fullStock: quantity,
    });
    if (!updatedContainer) {
      await rollback();
      throw new BadRequestError('Envases vacíos insuficientes para el llenado');
    }

    const reason = `Llenado de ${quantity} x ${updatedContainer.name}`;
    const movements: MovementData[] = [
      {
        type: 'egreso',
        articleType: 'container',
        article: updatedContainer._id,
        stock: 'vacio',
        quantity,
        reason,
        createdBy,
      },
      {
        type: 'ingreso',
        articleType: 'container',
        article: updatedContainer._id,
        stock: 'lleno',
        quantity,
        reason,
        createdBy,
      },
    ];
    if (consumption.water > 0 && water) {
      movements.push({
        type: 'egreso',
        articleType: 'supply',
        article: water._id,
        quantity: consumption.water,
        reason,
        createdBy,
      });
    }
    if (consumption.gas > 0 && gas) {
      movements.push({
        type: 'egreso',
        articleType: 'supply',
        article: gas._id,
        quantity: consumption.gas,
        reason,
        createdBy,
      });
    }
    await inventoryService.createMany(movements);

    return { container: updatedContainer, consumption };
  },

  /**
   * Carga: llenos de planta → camión.
   * Descarga: lo que vuelve en el camión. Los llenos vuelven a planta y los vacíos (los envases
   * que devolvieron los clientes a cambio de uno lleno) suman a vacíos. Cada vacío corresponde a
   * un lleno que se entregó, así que el camión descuenta llenos + vacíos.
   */
  async moveTruck(
    id: string,
    action: TruckAction,
    quantity: number,
    createdBy: UserId,
    empty = 0,
  ) {
    const container = await getContainer(id);
    const loading = action === 'cargar';
    if (loading && empty > 0) {
      throw new BadRequestError('Al cargar el camión solo se cargan envases llenos');
    }
    const fromTruck = quantity + empty;
    if (fromTruck < 1) {
      throw new BadRequestError('Indicá al menos un envase');
    }
    const available = loading ? container.fullStock : container.truckStock;

    if (available < fromTruck) {
      throw new BadRequestError(
        loading
          ? `No hay suficientes envases llenos en planta: hay ${available}`
          : `No hay suficientes envases en el camión: hay ${available} y vuelven ${fromTruck}`,
      );
    }

    const updated = await containerService.moveStock(
      id,
      loading
        ? { fullStock: -quantity, truckStock: quantity }
        : { truckStock: -fromTruck, fullStock: quantity, emptyStock: empty },
    );
    if (!updated) {
      throw new BadRequestError('Stock insuficiente para el movimiento');
    }

    const reason = loading ? 'Carga al camión' : 'Descarga del camión';
    const base = { articleType: 'container' as const, article: updated._id, reason, createdBy };
    const movements: MovementData[] = loading
      ? [
          { ...base, type: 'egreso', stock: 'lleno', quantity },
          { ...base, type: 'ingreso', stock: 'camion', quantity, location: 'Camión' },
        ]
      : [{ ...base, type: 'egreso', stock: 'camion', quantity: fromTruck }];
    if (!loading && quantity > 0) {
      movements.push({ ...base, type: 'ingreso', stock: 'lleno', quantity, location: 'Planta' });
    }
    if (!loading && empty > 0) {
      movements.push({
        ...base,
        type: 'ingreso',
        stock: 'vacio',
        quantity: empty,
        location: 'Planta',
        reason: 'Vacíos devueltos en el camión',
      });
    }
    await inventoryService.createMany(movements);

    return updated;
  },
};
