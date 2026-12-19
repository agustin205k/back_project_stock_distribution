import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Container } from '../models/container.model';
import { containerService } from './container.service';

/**
 * moveStock es la protección contra el stock negativo: la condición va en el
 * filtro de la consulta, así dos operaciones simultáneas no pueden descontar
 * lo mismo dos veces.
 */
describe('containerService.moveStock', () => {
  it('exige en el filtro que alcance cada stock que se descuenta', (t) => {
    const update = t.mock.method(Container, 'findOneAndUpdate', () => null as never);

    containerService.moveStock('c1', { emptyStock: -10, fullStock: 10 });

    const [filter, changes, options] = update.mock.calls[0].arguments as unknown[];
    assert.deepEqual(filter, { _id: 'c1', emptyStock: { $gte: 10 } });
    assert.deepEqual(changes, { $inc: { emptyStock: -10, fullStock: 10 } });
    assert.deepEqual(options, { returnDocument: 'after' });
  });

  it('protege los dos stocks al cargar el camión', (t) => {
    const update = t.mock.method(Container, 'findOneAndUpdate', () => null as never);

    containerService.moveStock('c1', { fullStock: -5, truckStock: 5 });

    assert.deepEqual(update.mock.calls[0].arguments[0], { _id: 'c1', fullStock: { $gte: 5 } });
  });

  it('un ingreso no agrega condiciones', (t) => {
    const update = t.mock.method(Container, 'findOneAndUpdate', () => null as never);

    containerService.moveStock('c1', { emptyStock: 20 });

    assert.deepEqual(update.mock.calls[0].arguments[0], { _id: 'c1' });
  });
});
