import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { containerService } from '../../product/services/container.service';
import { productService } from '../../product/services/product.service';
import { summarizeContainers } from '../helpers/clientContainer.helpers';
import { ContainerLossReason } from '../models/clientContainer.model';
import { clientService } from '../services/client.service';
import { clientContainerService } from '../services/clientContainer.service';
import { clientContainerUseCases } from './clientContainer.useCases';

const CLIENT = '64b000000000000000000001';
const SIFON = '64b000000000000000000002';
const BIDON = '64b000000000000000000003';
const USER = '64b000000000000000000004';
const DISPENSER = '64b000000000000000000005';

type MockContext = { mock: { method: typeof import('node:test').mock.method } };

function record(container: string, delivered: number, returned = 0, missing = 0, day = 1) {
  return {
    kind: 'container' as const,
    itemId: container,
    name: container === SIFON ? 'Sifón' : 'Bidón',
    delivered,
    returned,
    missing,
    missingReason: missing > 0 ? ContainerLossReason.ROTO : null,
    createdAt: new Date(2026, 0, day),
  };
}

function mockClient(t: MockContext, history: ReturnType<typeof record>[]) {
  t.mock.method(clientService, 'findById', async () => ({ _id: CLIENT, name: 'Ana' }) as never);
  t.mock.method(clientContainerService, 'listByClient', async () => history as never);
  t.mock.method(containerService, 'findById', async (id: string) =>
    ({ _id: id, name: id === SIFON ? 'Sifón' : 'Bidón' }) as never,
  );
  t.mock.method(productService, 'findById', async (id: string) =>
    id === DISPENSER ? ({ _id: id, name: 'Dispenser frío/calor' } as never) : null,
  );
  return t.mock.method(clientContainerService, 'createMany', async (data: unknown) => data as never);
}

describe('summarizeContainers', () => {
  it('suma entregados y resta devueltos y no devueltos por envase', () => {
    const result = summarizeContainers([
      record(SIFON, 4, 0, 0, 1),
      record(BIDON, 2, 0, 0, 1),
      record(SIFON, 3, 3, 1, 8),
    ]);

    assert.deepEqual(
      result.balances.map(({ name, held }) => [name, held]),
      [
        ['Bidón', 2],
        ['Sifón', 3],
      ],
    );
    assert.equal(result.exceptions.length, 1);
    assert.equal(result.exceptions[0].quantity, 1);
    assert.equal(result.exceptions[0].reason, ContainerLossReason.ROTO);
    assert.deepEqual(result.lastVisitAt, new Date(2026, 0, 8));
  });

  it('separa los productos prestados de los envases', () => {
    const result = summarizeContainers([
      record(SIFON, 2),
      {
        kind: 'product' as const,
        itemId: DISPENSER,
        name: 'Dispenser frío/calor',
        delivered: 1,
        returned: 0,
        missing: 0,
        createdAt: new Date(2026, 0, 2),
      },
    ]);

    assert.deepEqual(
      result.balances.map(({ kind, name, held }) => [kind, name, held]),
      [
        ['container', 'Sifón', 2],
        ['product', 'Dispenser frío/calor', 1],
      ],
    );
  });

  it('un envase o producto borrado conserva su tipo', () => {
    const result = summarizeContainers([
      { kind: 'product', itemId: DISPENSER, name: null, delivered: 1, returned: 0, missing: 0, createdAt: new Date() },
    ]);
    assert.equal(result.balances[0].name, 'Producto eliminado');
  });

  it('no muestra los envases que ya devolvió todos', () => {
    const result = summarizeContainers([record(SIFON, 2, 0, 0, 1), record(SIFON, 0, 2, 0, 8)]);
    assert.deepEqual(result.balances, []);
  });
});

describe('clientContainerUseCases.registerVisit', () => {
  it('guarda la visita y descarta los envases sin movimiento', async (t) => {
    const create = mockClient(t, [record(SIFON, 4)]);

    await clientContainerUseCases.registerVisit({
      client: CLIENT,
      recordedBy: USER,
      items: [
        { container: SIFON, delivered: 4, returned: 3, missing: 1, missingReason: ContainerLossReason.PERDIDO },
        { container: BIDON, delivered: 0, returned: 0, missing: 0 },
      ],
    });

    const saved = create.mock.calls[0].arguments[0] as Record<string, unknown>[];
    assert.equal(saved.length, 1);
    assert.equal(saved[0].missingReason, ContainerLossReason.PERDIDO);
  });

  it('registra un producto prestado, como un dispenser', async (t) => {
    const create = mockClient(t, []);

    await clientContainerUseCases.registerVisit({
      client: CLIENT,
      recordedBy: USER,
      items: [{ product: DISPENSER, delivered: 1, returned: 0, missing: 0 }],
    });

    const saved = create.mock.calls[0].arguments[0] as Record<string, unknown>[];
    assert.equal(saved[0].product, DISPENSER);
    assert.equal(saved[0].container, null);
  });

  it('rechaza un ítem que no es ni envase ni producto', async (t) => {
    mockClient(t, []);

    await assert.rejects(
      clientContainerUseCases.registerVisit({
        client: CLIENT,
        recordedBy: USER,
        items: [{ delivered: 1, returned: 0, missing: 0 }],
      }),
      /envase o un producto/,
    );
  });

  it('pide un motivo para los envases que no volvieron', async (t) => {
    const create = mockClient(t, [record(SIFON, 4)]);

    await assert.rejects(
      clientContainerUseCases.registerVisit({
        client: CLIENT,
        recordedBy: USER,
        items: [{ container: SIFON, delivered: 0, returned: 3, missing: 1 }],
      }),
      /motivo/,
    );
    assert.equal(create.mock.callCount(), 0);
  });

  it('no deja devolver más envases de los que tiene el cliente', async (t) => {
    mockClient(t, [record(SIFON, 2)]);

    await assert.rejects(
      clientContainerUseCases.registerVisit({
        client: CLIENT,
        recordedBy: USER,
        items: [{ container: SIFON, delivered: 5, returned: 3, missing: 0 }],
      }),
      /tiene 2/,
    );
  });

  it('rechaza una visita sin ningún envase', async (t) => {
    mockClient(t, []);

    await assert.rejects(
      clientContainerUseCases.registerVisit({
        client: CLIENT,
        recordedBy: USER,
        items: [{ container: SIFON, delivered: 0, returned: 0, missing: 0 }],
      }),
      /al menos un envase/,
    );
  });
});
