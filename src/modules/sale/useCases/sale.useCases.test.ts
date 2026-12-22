import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { BadRequestError, ConflictError, NotFoundError } from '../../../shared/errors/app.error';
import { saleService } from '../services/sale.service';
import { saleUseCases } from './sale.useCases';

const CLIENT = '64b000000000000000000001';
const PRODUCT = '64b000000000000000000002';
const USER = '64b000000000000000000003';

describe('saleUseCases.create: generación de boletas', () => {
  it('guarda la boleta con el total calculado e ignora el total que manda el cliente', async (t) => {
    const create = t.mock.method(saleService, 'create', async (data: unknown) => data);

    await saleUseCases.create({
      client: CLIENT,
      items: [{ product: PRODUCT as never, quantity: 2, price: 6000 }],
      total: 100, // total manipulado
      paymentMethod: PaymentMethod.FIADO,
      paid: 2000,
      createdBy: USER,
    });

    assert.equal(create.mock.callCount(), 1);
    assert.deepEqual(create.mock.calls[0].arguments[0], {
      client: CLIENT,
      items: [{ product: PRODUCT, quantity: 2, price: 6000 }],
      createdBy: USER,
      total: 12000,
      paid: 2000,
      paymentMethod: PaymentMethod.FIADO,
    });
  });

  it('una venta en efectivo sin importe cobrado se guarda como pagada', async (t) => {
    const create = t.mock.method(saleService, 'create', async (data: unknown) => data);

    await saleUseCases.create({
      client: CLIENT,
      items: [{ product: PRODUCT as never, quantity: 1, price: 3500 }],
      paymentMethod: PaymentMethod.EFECTIVO,
    });

    const saved = create.mock.calls[0].arguments[0] as { total: number; paid: number };
    assert.equal(saved.total, 3500);
    assert.equal(saved.paid, 3500);
  });

  it('no guarda nada si lo cobrado supera el total', async (t) => {
    const create = t.mock.method(saleService, 'create', async (data: unknown) => data);

    assert.throws(
      () =>
        saleUseCases.create({
          client: CLIENT,
          items: [{ product: PRODUCT as never, quantity: 1, price: 1000 }],
          paid: 5000,
        }),
      BadRequestError,
    );
    assert.equal(create.mock.callCount(), 0);
  });
});

describe('saleUseCases.create: reenvíos de la misma venta', () => {
  const input = {
    client: CLIENT,
    items: [{ product: PRODUCT as never, quantity: 1, price: 1000 }],
    createdBy: USER,
    requestId: 'intento-1',
  };
  const saved = { ...input, total: 1000, paid: 1000, paymentMethod: PaymentMethod.EFECTIVO };

  it('guarda la venta con su clave la primera vez', async (t) => {
    t.mock.method(saleService, 'findByRequestId', async () => null as never);
    const create = t.mock.method(saleService, 'create', async (data: unknown) => data as never);

    await saleUseCases.create(input);
    assert.deepEqual(create.mock.calls[0].arguments[0], saved);
  });

  it('un reenvío devuelve la venta guardada sin crear otra', async (t) => {
    t.mock.method(saleService, 'findByRequestId', async () => saved as never);
    const create = t.mock.method(saleService, 'create', async () => ({}) as never);

    assert.equal(await saleUseCases.create(input), saved);
    assert.equal(create.mock.callCount(), 0);
  });

  it('responde 409 si la clave ya se usó con otro contenido', async (t) => {
    t.mock.method(saleService, 'findByRequestId', async () => ({ ...saved, total: 9 }) as never);

    await assert.rejects(async () => saleUseCases.create(input), ConflictError);
  });

  it('si dos envíos se cruzan, el segundo devuelve la venta del primero', async (t) => {
    let searches = 0;
    t.mock.method(saleService, 'findByRequestId', async () => (searches++ ? saved : null) as never);
    t.mock.method(saleService, 'create', async () => {
      throw Object.assign(new Error('E11000'), { code: 11000 });
    });

    assert.equal(await saleUseCases.create(input), saved);
  });

  it('otro error al guardar no se oculta', async (t) => {
    t.mock.method(saleService, 'findByRequestId', async () => null as never);
    t.mock.method(saleService, 'create', async () => {
      throw new Error('sin conexión');
    });

    await assert.rejects(async () => saleUseCases.create(input), /sin conexión/);
  });
});

describe('saleUseCases: gestión de boletas', () => {
  it('devuelve la boleta pedida', async (t) => {
    const sale = { _id: 'v1', total: 1000 };
    const findById = t.mock.method(saleService, 'findById', async () => sale as never);

    assert.equal(await saleUseCases.getById('v1'), sale);
    assert.deepEqual(findById.mock.calls[0].arguments, ['v1']);
  });

  it('responde 404 si la boleta no existe', async (t) => {
    t.mock.method(saleService, 'findById', async () => null as never);

    await assert.rejects(saleUseCases.getById('no-existe'), NotFoundError);
  });

  it('lista las boletas desde el servicio', async (t) => {
    const sales = [{ _id: 'v1' }, { _id: 'v2' }];
    t.mock.method(saleService, 'list', async () => sales as never);

    assert.equal(await saleUseCases.list(), sales);
  });
});
