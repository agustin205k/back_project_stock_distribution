import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, afterEach, before, beforeEach, describe, it, mock } from 'node:test';
import express from 'express';
import { RateLimitHit } from '../../../config/rateLimitStore.config';
import { authorize } from '../../../middleware/authorize.middleware';
import { errorHandler } from '../../../middleware/errorHandler.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { UserRole } from '../../../shared/enums/role.enum';
import { userService } from '../../user/services/user.service';
import { authRouter } from './auth.router';

const app = express();
app.use(express.json());
app.use('/auth', authRouter);
app.get('/solo-admin', authenticate, authorize(UserRole.ADMIN), (_req, res) => {
  res.json({ ok: true });
});
app.use(errorHandler);

describe('acceso a administración con código', () => {
  let server: ReturnType<typeof app.listen>;
  let url: string;
  let hits: number;
  const previous = { key: process.env.JWT_KEY, code: process.env.ADMIN_CODE };

  before(async () => {
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  after(() => {
    server.close();
    server.closeAllConnections();
    for (const [name, value] of [['JWT_KEY', previous.key], ['ADMIN_CODE', previous.code]] as const) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });

  beforeEach(() => {
    process.env.JWT_KEY = 'clave-de-prueba';
    process.env.ADMIN_CODE = '482913';
    hits = 0;
    // En la base figura como admin: igual tiene que pedir el código.
    const user = {
      id: 'u1',
      email: 'a@x.test',
      active: true,
      role: UserRole.ADMIN,
      comparePassword: async (password: string) => password === 'secreta',
      toJSON: () => ({ id: 'u1', email: 'a@x.test', role: UserRole.ADMIN }),
    };
    mock.method(userService, 'findByEmailWithPassword', (async () => user) as never);
    mock.method(userService, 'findById', (async () => user) as never);
    mock.method(RateLimitHit, 'findOneAndUpdate', (() => ({
      lean: async () => ({ count: ++hits }),
    })) as never);
  });
  afterEach(() => mock.restoreAll());

  const post = (path: string, body: unknown, token?: string) =>
    fetch(url + path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
  const get = (path: string, token: string) =>
    fetch(url + path, { headers: { Authorization: `Bearer ${token}` } });
  const session = async (response: Response) =>
    (await response.json()) as { token: string; user: { role: string } };
  const login = async () =>
    session(await post('/auth/login', { email: 'a@x.test', password: 'secreta' }));

  it('el login entra como reparto y no abre administración', async () => {
    const { token, user } = await login();
    assert.equal(user.role, 'repartidor');
    assert.equal((await get('/solo-admin', token)).status, 403);
    assert.equal(((await (await get('/auth/me', token)).json()) as { role: string }).role, 'repartidor');
  });

  it('con el código correcto abre administración', async () => {
    const response = await post('/auth/admin', { code: '482913' }, (await login()).token);
    assert.equal(response.status, 200);
    const { token, user } = await session(response);
    assert.equal(user.role, 'admin');
    assert.equal((await get('/solo-admin', token)).status, 200);
    assert.equal(((await (await get('/auth/me', token)).json()) as { role: string }).role, 'admin');
  });

  it('rechaza un código incorrecto o sin haber iniciado sesión', async () => {
    assert.equal((await post('/auth/admin', { code: '000000' }, (await login()).token)).status, 403);
    assert.equal((await post('/auth/admin', { code: '482913' })).status, 401);
  });

  it('frena después de 5 intentos', async () => {
    const { token } = await login();
    hits = 5;
    assert.equal((await post('/auth/admin', { code: '482913' }, token)).status, 429);
  });

  it('sin código configurado, o muy corto, no deja entrar', async () => {
    mock.method(console, 'error', () => {});
    const { token } = await login();
    for (const code of ['', '123']) {
      process.env.ADMIN_CODE = code;
      assert.equal((await post('/auth/admin', { code: code || 'x' }, token)).status, 503);
    }
  });
});
