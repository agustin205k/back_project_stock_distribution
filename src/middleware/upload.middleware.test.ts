import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseDataField } from './upload.middleware';

describe('Subida: campo "data" del formulario', () => {
  it('convierte el JSON en el body con sus tipos', () => {
    assert.deepEqual(parseDataField({ data: '{"name":"Soda","price":10,"container":null}' }), {
      name: 'Soda',
      price: 10,
      container: null,
    });
  });

  it('sin campo "data" devuelve un body vacío', () => {
    assert.deepEqual(parseDataField({}), {});
    assert.deepEqual(parseDataField(undefined), {});
  });

  it('rechaza JSON inválido, listas y valores sueltos', () => {
    for (const data of ['{roto', '[1,2]', '"texto"', 'null']) {
      assert.throws(() => parseDataField({ data }), /objeto JSON/);
    }
  });
});
