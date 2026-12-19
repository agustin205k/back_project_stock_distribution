import assert from 'node:assert/strict';
import { describe, it, type TestContext } from 'node:test';
import { BadRequestError, NotFoundError } from '../../../shared/errors/app.error';
import { transactionRunner } from '../../../shared/utils/transaction.util';
import { inventoryService, supplyService, type MovementData } from '../../inventory/services/inventory.service';
import { containerService } from '../../product/services/container.service';
import { productService } from '../../product/services/product.service';
import { purchaseService } from '../services/purchase.service';
import { supplierMovementService } from '../services/supplierMovement.service';
import { purchaseUseCases } from './purchase.useCases';
import { supplierUseCases } from './supplier.useCases';

const SUPPLIER = 'sup1';
const PRODUCT = 'p1';
const CONTAINER = 'c1';
const WATER = 'w1';
const USER = 'u1';

/**
 * Simula la base con los tres stocks que toca una compra. `transactionRunner.run`
 * guarda una copia del estado y la restaura si algo falla, igual que una
 * transacción de MongoDB.
 */
function setupPurchase(t: TestContext, { supplierActive = true } = {}) {
  let state = {
    productStock: 10,
    emptyStock: 5,
    water: 100,
    purchases: [] as unknown[],
    movements: [] as MovementData[],
    supplierCharges: [] as Array<{ amountCents: number }>,
  };
  const clone = () => structuredClone(state);

  t.mock.method(supplierUseCases, 'getById', async (id: string) => {
    if (id !== SUPPLIER) throw new NotFoundError('Proveedor no encontrado');
    return { _id: SUPPLIER, name: 'Aguas del Norte', isActive: supplierActive } as never;
  });
  t.mock.method(transactionRunner, 'run', async (work: () => Promise<unknown>) => {
    const snapshot = clone();
    try {
      return await work();
    } catch (error) {
      state = snapshot;
      throw error;
    }
  });
  t.mock.method(productService, 'addStock', async (id: string, quantity: number) => {
    if (id !== PRODUCT) return null as never;
    state.productStock += quantity;
    return { _id: id, name: 'Bidón 20 L', stock: state.productStock } as never;
  });
  t.mock.method(containerService, 'moveStock', async (id: string, changes: { emptyStock?: number }) => {
    if (id !== CONTAINER) return null as never;
    state.emptyStock += changes.emptyStock ?? 0;
    return { _id: id, name: 'Sifón', emptyStock: state.emptyStock } as never;
  });
  t.mock.method(supplyService, 'adjustStock', async (id: unknown, delta: number) => {
    if (id !== WATER) return null as never;
    state.water += delta;
    return { _id: id, name: 'Agua', stock: state.water } as never;
  });
  t.mock.method(purchaseService, 'create', async (data: unknown) => {
    const purchase = { _id: `compra${state.purchases.length + 1}`, ...(data as object) };
    state.purchases.push(purchase);
    return purchase as never;
  });
  t.mock.method(inventoryService, 'createMany', async (data: MovementData[]) => {
    state.movements.push(...data);
    return data as never;
  });
  t.mock.method(supplierMovementService, 'create', async (data: { amountCents: number }) => {
    state.supplierCharges.push(data);
    return data as never;
  });

  return { state: () => state };
}

describe('Compras: ingreso de stock', () => {
  it('suma cada artículo a su stock: productos, envases vacíos e insumos', async (t) => {
    const db = setupPurchase(t);

    await purchaseUseCases.create(
      {
        supplier: SUPPLIER,
        items: [
          { articleType: 'product', article: PRODUCT, quantity: 5, unitCostCents: 200000 },
          { articleType: 'container', article: CONTAINER, quantity: 10, unitCostCents: 50000 },
          { articleType: 'supply', article: WATER, quantity: 100.5, unitCostCents: 100 },
        ],
      },
      USER,
    );

    const state = db.state();
    assert.equal(state.productStock, 15);
    assert.equal(state.emptyStock, 15);
    assert.equal(state.water, 200.5);
  });

  it('deja un movimiento de ingreso por artículo, con los envases como vacíos', async (t) => {
    const db = setupPurchase(t);

    await purchaseUseCases.create(
      {
        supplier: SUPPLIER,
        items: [
          { articleType: 'product', article: PRODUCT, quantity: 2, unitCostCents: 1000 },
          { articleType: 'container', article: CONTAINER, quantity: 3, unitCostCents: 1000 },
        ],
      },
      USER,
    );

    assert.deepEqual(
      db.state().movements.map((m) => [m.type, m.articleType, m.stock, m.quantity, m.reason]),
      [
        ['ingreso', 'product', undefined, 2, 'Compra a Aguas del Norte'],
        ['ingreso', 'container', 'vacio', 3, 'Compra a Aguas del Norte'],
      ],
    );
  });

  it('carga el total de la compra en la cuenta del proveedor', async (t) => {
    const db = setupPurchase(t);

    await purchaseUseCases.create(
      {
        supplier: SUPPLIER,
        items: [
          { articleType: 'product', article: PRODUCT, quantity: 5, unitCostCents: 200000 },
          { articleType: 'supply', article: WATER, quantity: 100.5, unitCostCents: 100 },
        ],
      },
      USER,
    );

    // 5 x $2000 + 100,5 x $1 = $10.100,50
    assert.deepEqual(
      db.state().supplierCharges.map((c) => c.amountCents),
      [1010050],
    );
  });

  it('si un artículo no existe no queda nada guardado (transacción)', async (t) => {
    const db = setupPurchase(t);

    await assert.rejects(
      purchaseUseCases.create(
        {
          supplier: SUPPLIER,
          items: [
            { articleType: 'product', article: PRODUCT, quantity: 7, unitCostCents: 1000 },
            { articleType: 'container', article: 'no-existe', quantity: 1, unitCostCents: 1000 },
          ],
        },
        USER,
      ),
      NotFoundError,
    );

    const state = db.state();
    assert.equal(state.productStock, 10, 'no suma el primer artículo');
    assert.equal(state.purchases.length, 0);
    assert.equal(state.movements.length, 0);
    assert.equal(state.supplierCharges.length, 0);
  });

  it('rechaza artículos repetidos sin tocar el stock', async (t) => {
    const db = setupPurchase(t);

    await assert.rejects(
      purchaseUseCases.create(
        {
          supplier: SUPPLIER,
          items: [
            { articleType: 'product', article: PRODUCT, quantity: 1, unitCostCents: 1000 },
            { articleType: 'product', article: PRODUCT, quantity: 2, unitCostCents: 1000 },
          ],
        },
        USER,
      ),
      BadRequestError,
    );
    assert.equal(db.state().productStock, 10);
  });

  it('rechaza compras a un proveedor inactivo sin tocar el stock', async (t) => {
    const db = setupPurchase(t, { supplierActive: false });

    await assert.rejects(
      purchaseUseCases.create(
        { supplier: SUPPLIER, items: [{ articleType: 'product', article: PRODUCT, quantity: 1, unitCostCents: 1 }] },
        USER,
      ),
      /inactivo/,
    );
    assert.equal(db.state().productStock, 10);
  });
});
