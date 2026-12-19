import assert from 'node:assert/strict';
import { describe, it, type TestContext } from 'node:test';
import { BadRequestError, NotFoundError } from '../../../shared/errors/app.error';
import { containerService } from '../../product/services/container.service';
import { inventoryService, supplyService, type MovementData } from '../services/inventory.service';
import { inventoryUseCases } from './inventory.useCases';

const CONTAINER_ID = 'c1';
const WATER_ID = 's-agua';
const GAS_ID = 's-gas';
const USER = 'u1';

interface FakeContainer {
  _id: string;
  name: string;
  type: 'soda' | 'bidon';
  capacityLiters: number;
  gasPerUnit: number;
  emptyStock: number;
  fullStock: number;
  truckStock: number;
  active: boolean;
}

interface FakeSupply {
  _id: string;
  kind: 'agua' | 'gas';
  name: string;
  unit: 'litros' | 'kg';
  stock: number;
}

interface StockSetup {
  container?: Partial<FakeContainer> | null;
  water?: number | null;
  gas?: number | null;
}

/**
 * Almacén en memoria que reemplaza a la base. Igual que las consultas reales
 * (`$inc` con `$gte` en el filtro), nunca deja un stock en negativo: si no
 * alcanza, devuelve null sin modificar nada.
 */
function setupStock(t: TestContext, setup: StockSetup = {}) {
  const container: FakeContainer | null =
    setup.container === null
      ? null
      : {
          _id: CONTAINER_ID,
          name: 'Sifón 1.5 L',
          type: 'soda',
          capacityLiters: 1.5,
          gasPerUnit: 0.01,
          emptyStock: 0,
          fullStock: 0,
          truckStock: 0,
          active: true,
          ...setup.container,
        };

  const supplies = new Map<string, FakeSupply>();
  if (setup.water !== null) {
    supplies.set(WATER_ID, { _id: WATER_ID, kind: 'agua', name: 'Agua', unit: 'litros', stock: setup.water ?? 0 });
  }
  if (setup.gas !== null) {
    supplies.set(GAS_ID, { _id: GAS_ID, kind: 'gas', name: 'Gas (CO2)', unit: 'kg', stock: setup.gas ?? 0 });
  }
  const movements: MovementData[] = [];
  const round = (value: number) => Math.round(value * 1000) / 1000;

  t.mock.method(containerService, 'findById', async (id: string) =>
    container && id === container._id ? ({ ...container } as never) : (null as never),
  );
  const moveStock = t.mock.method(
    containerService,
    'moveStock',
    async (id: string, changes: Partial<Record<'emptyStock' | 'fullStock' | 'truckStock', number>>) => {
      if (!container || id !== container._id) return null as never;
      for (const [field, delta] of Object.entries(changes)) {
        if (container[field as keyof typeof changes] + (delta ?? 0) < 0) return null as never;
      }
      for (const [field, delta] of Object.entries(changes)) {
        container[field as keyof typeof changes] += delta ?? 0;
      }
      return { ...container } as never;
    },
  );

  t.mock.method(supplyService, 'findById', async (id: string) => {
    const supply = supplies.get(String(id));
    return (supply ? { ...supply } : null) as never;
  });
  t.mock.method(supplyService, 'findByKind', async (kind: string) => {
    const supply = [...supplies.values()].find((item) => item.kind === kind);
    return (supply ? { ...supply } : null) as never;
  });
  const adjustStock = t.mock.method(supplyService, 'adjustStock', async (id: unknown, delta: number) => {
    const supply = supplies.get(String(id));
    if (!supply || supply.stock + delta < 0) return null as never;
    supply.stock = round(supply.stock + delta);
    return { ...supply } as never;
  });

  t.mock.method(inventoryService, 'create', async (data: MovementData) => {
    movements.push(data);
    return data as never;
  });
  t.mock.method(inventoryService, 'createMany', async (data: MovementData[]) => {
    movements.push(...data);
    return data as never;
  });

  return {
    container: () => container,
    water: () => supplies.get(WATER_ID)?.stock,
    gas: () => supplies.get(GAS_ID)?.stock,
    movements,
    moveStock,
    adjustStock,
  };
}

describe('Registro de envases vacíos', () => {
  it('suma los vacíos y deja el movimiento de ingreso', async (t) => {
    const stock = setupStock(t, { container: { emptyStock: 5 } });

    const result = await inventoryUseCases.registerEmpty(CONTAINER_ID, 20, 'Compra', USER);

    assert.equal(result.emptyStock, 25);
    assert.equal(stock.container()?.emptyStock, 25);
    assert.deepEqual(stock.movements, [
      {
        type: 'ingreso',
        articleType: 'container',
        article: CONTAINER_ID,
        stock: 'vacio',
        quantity: 20,
        reason: 'Compra',
        createdBy: USER,
      },
    ]);
  });

  it('usa un motivo por defecto si no se informa', async (t) => {
    const stock = setupStock(t);
    await inventoryUseCases.registerEmpty(CONTAINER_ID, 1, undefined, USER);
    assert.equal(stock.movements[0].reason, 'Ingreso de envases vacíos');
  });

  it('responde 404 si el envase no existe y no registra movimientos', async (t) => {
    const stock = setupStock(t, { container: null });
    await assert.rejects(inventoryUseCases.registerEmpty('otro', 5, undefined, USER), NotFoundError);
    assert.equal(stock.movements.length, 0);
  });
});

describe('Llenado de envases', () => {
  it('pasa vacíos a llenos y descuenta agua y gas', async (t) => {
    const stock = setupStock(t, { container: { emptyStock: 50 }, water: 1000, gas: 5 });

    const result = await inventoryUseCases.fill(CONTAINER_ID, 30, USER);

    assert.deepEqual(result.consumption, { water: 45, gas: 0.3 });
    assert.equal(stock.container()?.emptyStock, 20);
    assert.equal(stock.container()?.fullStock, 30);
    assert.equal(stock.water(), 955);
    assert.equal(stock.gas(), 4.7);
  });

  it('deja cuatro movimientos: egreso de vacíos, ingreso de llenos, agua y gas', async (t) => {
    const stock = setupStock(t, { container: { emptyStock: 10 }, water: 100, gas: 1 });

    await inventoryUseCases.fill(CONTAINER_ID, 10, USER);

    assert.deepEqual(
      stock.movements.map((m) => [m.type, m.articleType, m.stock ?? null, m.quantity]),
      [
        ['egreso', 'container', 'vacio', 10],
        ['ingreso', 'container', 'lleno', 10],
        ['egreso', 'supply', null, 15],
        ['egreso', 'supply', null, 0.1],
      ],
    );
    assert.ok(stock.movements.every((m) => m.createdBy === USER));
  });

  it('un bidón sin gas descuenta solo agua y funciona aunque no exista el insumo gas', async (t) => {
    const stock = setupStock(t, {
      container: { type: 'bidon', capacityLiters: 20, gasPerUnit: 0, emptyStock: 5 },
      water: 200,
      gas: null,
    });

    const result = await inventoryUseCases.fill(CONTAINER_ID, 5, USER);

    assert.deepEqual(result.consumption, { water: 100, gas: 0 });
    assert.equal(stock.water(), 100);
    assert.equal(stock.movements.filter((m) => m.articleType === 'supply').length, 1);
  });

  it('no llena más envases que los vacíos disponibles', async (t) => {
    const stock = setupStock(t, { container: { emptyStock: 3 }, water: 1000, gas: 5 });

    await assert.rejects(inventoryUseCases.fill(CONTAINER_ID, 4, USER), BadRequestError);

    assert.equal(stock.container()?.emptyStock, 3);
    assert.equal(stock.water(), 1000);
    assert.equal(stock.adjustStock.mock.callCount(), 0);
    assert.equal(stock.movements.length, 0);
  });

  it('no llena si no alcanza el agua', async (t) => {
    const stock = setupStock(t, { container: { emptyStock: 10 }, water: 14, gas: 5 });

    await assert.rejects(inventoryUseCases.fill(CONTAINER_ID, 10, USER), /Agua insuficiente/);

    assert.equal(stock.container()?.emptyStock, 10);
    assert.equal(stock.water(), 14);
    assert.equal(stock.gas(), 5);
  });

  it('no llena si no alcanza el gas', async (t) => {
    const stock = setupStock(t, { container: { emptyStock: 10 }, water: 100, gas: 0.05 });

    await assert.rejects(inventoryUseCases.fill(CONTAINER_ID, 10, USER), /Gas insuficiente/);

    assert.equal(stock.water(), 100);
    assert.equal(stock.container()?.fullStock, 0);
  });

  it('pide registrar el insumo si todavía no existe', async (t) => {
    setupStock(t, { container: { emptyStock: 10 }, water: null, gas: 5 });
    await assert.rejects(inventoryUseCases.fill(CONTAINER_ID, 1, USER), /registrá el insumo agua/);
  });

  it('no llena un envase inactivo', async (t) => {
    setupStock(t, { container: { emptyStock: 10, active: false }, water: 100, gas: 5 });
    await assert.rejects(inventoryUseCases.fill(CONTAINER_ID, 1, USER), /inactivo/);
  });

  it('si otro llenado se lleva los vacíos a mitad de camino, devuelve el agua y el gas', async (t) => {
    const stock = setupStock(t, { container: { emptyStock: 10 }, water: 100, gas: 1 });
    // Simula que otra operación vació el stock entre la verificación y la actualización.
    stock.moveStock.mock.mockImplementationOnce(async () => null as never);

    await assert.rejects(inventoryUseCases.fill(CONTAINER_ID, 10, USER), /vacíos insuficientes/);

    assert.equal(stock.water(), 100);
    assert.equal(stock.gas(), 1);
    assert.equal(stock.container()?.emptyStock, 10);
    assert.equal(stock.movements.length, 0);
  });

  it('si el gas se agota a mitad de camino, devuelve el agua ya descontada', async (t) => {
    const stock = setupStock(t, { container: { emptyStock: 10 }, water: 100, gas: 1 });
    const realAdjust = stock.adjustStock.mock;
    // 1ª llamada: descuenta agua (normal). 2ª: el gas ya no alcanza.
    realAdjust.mockImplementationOnce(async () => null as never, 1);

    await assert.rejects(inventoryUseCases.fill(CONTAINER_ID, 10, USER), /Gas insuficiente/);

    assert.equal(stock.water(), 100);
    assert.equal(stock.gas(), 1);
    assert.equal(stock.container()?.fullStock, 0);
  });
});

describe('Carga y descarga del camión', () => {
  it('carga llenos de planta al camión', async (t) => {
    const stock = setupStock(t, { container: { fullStock: 30 } });

    const result = await inventoryUseCases.moveTruck(CONTAINER_ID, 'cargar', 10, USER);

    assert.equal(result.fullStock, 20);
    assert.equal(result.truckStock, 10);
    assert.deepEqual(
      stock.movements.map((m) => [m.type, m.stock, m.quantity]),
      [
        ['egreso', 'lleno', 10],
        ['ingreso', 'camion', 10],
      ],
    );
    assert.equal(stock.movements[1].location, 'Camión');
  });

  it('devuelve al almacén los llenos que vuelven en el camión', async (t) => {
    const stock = setupStock(t, { container: { fullStock: 20, truckStock: 10 } });

    await inventoryUseCases.moveTruck(CONTAINER_ID, 'descargar', 4, USER);

    assert.equal(stock.container()?.truckStock, 6);
    assert.equal(stock.container()?.fullStock, 24);
    assert.deepEqual(
      stock.movements.map((m) => [m.type, m.stock]),
      [
        ['egreso', 'camion'],
        ['ingreso', 'lleno'],
      ],
    );
  });

  it('no carga más de lo que hay en planta', async (t) => {
    const stock = setupStock(t, { container: { fullStock: 5 } });

    await assert.rejects(inventoryUseCases.moveTruck(CONTAINER_ID, 'cargar', 6, USER), /llenos en planta/);

    assert.equal(stock.container()?.fullStock, 5);
    assert.equal(stock.container()?.truckStock, 0);
    assert.equal(stock.movements.length, 0);
  });

  it('no descarga más de lo que hay en el camión', async (t) => {
    setupStock(t, { container: { fullStock: 5, truckStock: 2 } });
    await assert.rejects(inventoryUseCases.moveTruck(CONTAINER_ID, 'descargar', 3, USER), /en el camión/);
  });

  it('el total de envases llenos se conserva al cargar y descargar', async (t) => {
    const stock = setupStock(t, { container: { fullStock: 40 } });
    const total = () => (stock.container()?.fullStock ?? 0) + (stock.container()?.truckStock ?? 0);

    await inventoryUseCases.moveTruck(CONTAINER_ID, 'cargar', 25, USER);
    await inventoryUseCases.moveTruck(CONTAINER_ID, 'descargar', 7, USER);
    await inventoryUseCases.moveTruck(CONTAINER_ID, 'cargar', 3, USER);

    assert.equal(total(), 40);
    assert.equal(stock.container()?.truckStock, 21);
  });
});

describe('Insumos', () => {
  it('carga agua al stock y deja el movimiento', async (t) => {
    const stock = setupStock(t, { water: 10 });

    const result = await inventoryUseCases.loadSupply(WATER_ID, 500, undefined, USER);

    assert.equal(result.stock, 510);
    assert.equal(stock.water(), 510);
    assert.deepEqual(stock.movements, [
      {
        type: 'ingreso',
        articleType: 'supply',
        article: WATER_ID,
        quantity: 500,
        reason: 'Carga de agua',
        createdBy: USER,
      },
    ]);
  });

  it('responde 404 si el insumo no existe', async (t) => {
    setupStock(t, { water: null });
    await assert.rejects(inventoryUseCases.loadSupply(WATER_ID, 1, undefined, USER), NotFoundError);
  });
});

describe('Ciclo completo de un día', () => {
  it('compra de vacíos, llenado, carga, regreso y vuelta a llenar mantienen el stock consistente', async (t) => {
    const stock = setupStock(t, { water: 500, gas: 2 });

    await inventoryUseCases.registerEmpty(CONTAINER_ID, 100, 'Compra', USER);
    await inventoryUseCases.fill(CONTAINER_ID, 60, USER);
    await inventoryUseCases.moveTruck(CONTAINER_ID, 'cargar', 50, USER);
    await inventoryUseCases.moveTruck(CONTAINER_ID, 'descargar', 10, USER);
    await inventoryUseCases.registerEmpty(CONTAINER_ID, 40, 'Vacíos devueltos por clientes', USER);
    await inventoryUseCases.fill(CONTAINER_ID, 40, USER);

    const container = stock.container();
    assert.deepEqual(
      { vacios: container?.emptyStock, llenos: container?.fullStock, camion: container?.truckStock },
      { vacios: 40, llenos: 60, camion: 40 },
    );
    // 100 llenados x 1.5 L = 150 L; 100 x 0.01 kg = 1 kg
    assert.equal(stock.water(), 350);
    assert.equal(stock.gas(), 1);
    // Ningún stock quedó negativo y cada cambio dejó su movimiento.
    assert.ok([container?.emptyStock, container?.fullStock, container?.truckStock].every((v) => (v ?? 0) >= 0));
    // vacíos (1) + llenado (4) + carga (2) + descarga (2) + vacíos (1) + llenado (4)
    assert.equal(stock.movements.length, 1 + 4 + 2 + 2 + 1 + 4);
  });
});
