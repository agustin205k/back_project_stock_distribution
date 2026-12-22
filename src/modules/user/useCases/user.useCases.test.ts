import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { UserRole } from '../../../shared/enums/role.enum';
import { ConflictError } from '../../../shared/errors/app.error';
import { userService } from '../services/user.service';
import { userUseCases } from './user.useCases';

describe('una sola cuenta activa', () => {
  it('no deja crear otra', async (t) => {
    t.mock.method(userService, 'findByEmail', (async () => null) as never);
    t.mock.method(userService, 'findActive', (async () => ({ id: 'u1' })) as never);
    const create = t.mock.method(userService, 'create', (async () => ({})) as never);

    await assert.rejects(
      userUseCases.create({ name: 'Otro', email: 'o@x.test', password: 'secreta', role: UserRole.ADMIN }),
      ConflictError,
    );
    assert.equal(create.mock.callCount(), 0);
  });

  it('no deja reactivar otra, pero sí editar la que está en uso', async (t) => {
    let active = false;
    t.mock.method(userService, 'findById', (async () => ({ email: 'a@x.test', active })) as never);
    t.mock.method(userService, 'findActive', (async () => ({ id: 'u1' })) as never);
    const update = t.mock.method(userService, 'update', (async () => ({})) as never);

    await assert.rejects(userUseCases.update('u2', { active: true }), ConflictError);
    assert.equal(update.mock.callCount(), 0);

    active = true;
    await userUseCases.update('u1', { name: 'Azahares', active: true });
    assert.equal(update.mock.callCount(), 1);
  });
});
