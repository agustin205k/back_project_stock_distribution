import assert from 'node:assert/strict';
import { after, before, mock, test } from 'node:test';
import type { AddressInfo } from 'node:net';
import express from 'express';
import jwt from 'jsonwebtoken';
import { usersServices } from '../../user/services/user.service';
import { orderUseCases } from '../useCases/order.useCases';
import { orderRouter } from './order.router';

const app = express();
app.use(express.json());
app.use('/orders', orderRouter);
let server: ReturnType<typeof app.listen>;

async function status(role: string | null, method = 'GET', path = '', body?: object) {
  const { port } = server.address() as AddressInfo;
  const token = role ? jwt.sign({ id: '1', role }, process.env.JWT_KEY!) : '';
  const response = await fetch(`http://127.0.0.1:${port}/orders${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body && JSON.stringify(body),
  });
  return response.status;
}

before(async () => {
  process.env.JWT_KEY = 'clave-solo-para-tests';
  mock.method(usersServices, 'isActiveEmployee', async () => true);
  mock.method(orderUseCases, 'list', async () => []);
  mock.method(orderUseCases, 'changeStatus', async () => ({}));
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
});

after(() => {
  mock.restoreAll();
  server.closeAllConnections();
  server.close();
});

test('reparto ve los pedidos y los acepta o rechaza', async () => {
  const path = '/000000000000000000000001/status';
  assert.equal(await status('employee'), 200);
  assert.equal(await status('employee', 'PATCH', path, { status: 'CONFIRMADO' }), 200);
  assert.equal(await status('employee', 'PATCH', path, { status: 'ANULADO' }), 200);
});

test('cargar un pedido a mano es de administración, y sin sesión no se ve nada', async () => {
  assert.equal(await status('employee', 'POST', '', {}), 403);
  assert.equal(await status(null), 401);
});
