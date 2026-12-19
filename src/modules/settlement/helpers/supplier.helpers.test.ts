import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { pickSupplierFields } from './supplier.helpers';

describe('pickSupplierFields', () => {
  it('descarta los campos que no se pueden editar', () => {
    assert.deepEqual(pickSupplierFields({ name: 'Gas Norte', _id: 'x', createdAt: 'hoy' }), {
      name: 'Gas Norte',
    });
  });

  it('conserva isActive en false', () => {
    assert.deepEqual(pickSupplierFields({ isActive: false }), { isActive: false });
  });
});
