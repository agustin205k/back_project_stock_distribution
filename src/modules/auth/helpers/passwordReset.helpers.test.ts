import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildResetEmail,
  buildResetLink,
  createResetToken,
  hashResetToken,
} from './passwordReset.helpers';

describe('enlace para cambiar la contraseña', () => {
  it('crea tokens distintos y guarda solo su hash', () => {
    const first = createResetToken();
    const second = createResetToken();
    assert.match(first.token, /^[0-9a-f]{64}$/);
    assert.notEqual(first.token, second.token);
    assert.equal(first.tokenHash, hashResetToken(first.token));
    assert.notEqual(first.tokenHash, first.token);
  });

  it('arma el enlace del front sin barra doble', () => {
    assert.equal(
      buildResetLink('https://azahares.app/', 'abc'),
      'https://azahares.app/restablecer-contrasena?token=abc',
    );
  });

  it('el mail no deja meter HTML con el nombre', () => {
    const mail = buildResetEmail('<b>Ana</b>', 'https://x.test/?token=1', 30);
    assert.ok(mail.html.includes('&#60;b&#62;Ana'));
    assert.ok(!mail.html.includes('<b>Ana'));
    assert.ok(mail.text.includes('30 minutos'));
  });
});
