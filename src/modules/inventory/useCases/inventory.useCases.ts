import type { Types } from 'mongoose';
import { BadRequestError, NotFoundError } from '../../../shared/errors/app.error';
import { containerService } from '../../product/services/container.service';
import { SUPPLY_UNITS, type SupplyKind } from '../models/supply.model';
import {
  inventoryService,
  supplyService,
  type MovementData,
} from '../services/inventory.service';

type UserId = Types.ObjectId | string | undefined;

export type TruckAction = 'cargar' | 'descargar';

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
  create: (data: MovementData) => inventoryService.create(data),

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
   * Llenado de envases: pasa unidades de vacíos a llenos.
   * La producción no consume insumos: solo depende de los vacíos disponibles.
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

    const updatedContainer = await containerService.moveStock(id, {
      emptyStock: -quantity,
      fullStock: quantity,
    });
    if (!updatedContainer) {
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
    await inventoryService.createMany(movements);

    return updatedContainer;
  },

  /** Carga (llenos de planta → camión) o descarga (camión → llenos de planta). */
  async moveTruck(id: string, action: TruckAction, quantity: number, createdBy: UserId) {
    const container = await getContainer(id);
    const loading = action === 'cargar';
    const available = loading ? container.fullStock : container.truckStock;

    if (available < quantity) {
      throw new BadRequestError(
        loading
          ? `No hay suficientes envases llenos en planta: hay ${available}`
          : `No hay suficientes envases en el camión: hay ${available}`,
      );
    }

    const updated = await containerService.moveStock(
      id,
      loading
        ? { fullStock: -quantity, truckStock: quantity }
        : { truckStock: -quantity, fullStock: quantity },
    );
    if (!updated) {
      throw new BadRequestError('Stock insuficiente para el movimiento');
    }

    const reason = loading ? 'Carga al camión' : 'Descarga del camión';
    await inventoryService.createMany([
      {
        type: 'egreso',
        articleType: 'container',
        article: updated._id,
        stock: loading ? 'lleno' : 'camion',
        quantity,
        reason,
        createdBy,
      },
      {
        type: 'ingreso',
        articleType: 'container',
        article: updated._id,
        stock: loading ? 'camion' : 'lleno',
        quantity,
        location: loading ? 'Camión' : 'Planta',
        reason,
        createdBy,
      },
    ]);

    return updated;
  },
};
