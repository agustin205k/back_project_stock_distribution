import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import bcrypt from 'bcrypt';
import { mailer, type Mail } from '../../../config/mailer.config';
import { userService } from '../../user/services/user.service';
import { hashResetToken } from '../helpers/passwordReset.helpers';
import { passwordResetService } from '../services/passwordReset.service';
import { authUseCases } from './auth.useCases';

const USER_ID = 'u'.repeat(24);

function setup(user: unknown) {
  const saved: Array<{ user: string; tokenHash: string; expiresAt: Date }> = [];
  const mails: Mail[] = [];
  mock.method(userService, 'findByEmail', (async () => user) as never);
  mock.method(passwordResetService, 'replaceForUser', (async (u: string, tokenHash: string, expiresAt: Date) => {
    saved.push({ user: u, tokenHash, expiresAt });
  }) as never);
  mock.method(mailer, 'isConfigured', () => true);
  mock.method(mailer, 'send', async (mail: Mail) => {
    mails.push(mail);
  });
  return { saved, mails };
}

describe('authUseCases.resetPassword', () => {
  afterEach(() => mock.restoreAll());

  function setupReset(reset: unknown, active = true) {
    const updates: Array<[string, string]> = [];
    mock.method(passwordResetService, 'consume', (async () => reset) as never);
    mock.method(userService, 'findById', (async () => ({ _id: USER_ID, active })) as never);
    mock.method(userService, 'updatePasswordHash', (async (id: string, hash: string) => {
      updates.push([id, hash]);
    }) as never);
    return updates;
  }

  it('guarda la contraseña nueva hasheada', async () => {
    const updates = setupReset({ user: USER_ID });
    await authUseCases.resetPassword('a'.repeat(64), 'nueva123');
    assert.equal(updates[0][0], USER_ID);
    assert.ok(await bcrypt.compare('nueva123', updates[0][1]));
  });

  it('rechaza enlaces vencidos, usados o de usuarios inactivos', async () => {
    let updates = setupReset(null);
    await assert.rejects(authUseCases.resetPassword('a'.repeat(64), 'nueva123'), /venció/);
    mock.restoreAll();
    updates = setupReset({ user: USER_ID }, false);
    await assert.rejects(authUseCases.resetPassword('a'.repeat(64), 'nueva123'), /venció/);
    assert.equal(updates.length, 0);
  });
});

describe('authUseCases.requestPasswordReset', () => {
  afterEach(() => mock.restoreAll());

  it('manda el enlace al usuario y guarda solo el hash del token', async () => {
    process.env.FRONTEND_URL = 'https://azahares.test';
    const { saved, mails } = setup({ _id: USER_ID, name: 'Ana', email: 'ana@x.test', active: true });

    await authUseCases.requestPasswordReset('ana@x.test');

    assert.equal(mails.length, 1);
    assert.equal(mails[0].to, 'ana@x.test');
    const token = /token=([0-9a-f]{64})/.exec(mails[0].text)?.[1] as string;
    assert.equal(saved[0].user, USER_ID);
    assert.equal(saved[0].tokenHash, hashResetToken(token));
    assert.ok(saved[0].expiresAt.getTime() > Date.now());
  });

  it('con un email desconocido o un usuario inactivo no hace nada', async () => {
    for (const user of [null, { _id: USER_ID, name: 'Ana', email: 'ana@x.test', active: false }]) {
      const { saved, mails } = setup(user);
      await authUseCases.requestPasswordReset('ana@x.test');
      assert.equal(saved.length + mails.length, 0);
      mock.restoreAll();
    }
  });
});
