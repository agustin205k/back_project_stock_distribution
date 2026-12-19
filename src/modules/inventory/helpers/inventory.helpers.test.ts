import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calculateFillingConsumption } from './inventory.helpers';

describe('calculateFillingConsumption', () => {
  it('descuenta agua según la capacidad del envase y gas según el consumo por unidad', () => {
    assert.deepEqual(calculateFillingConsumption({ capacityLiters: 1.5, gasPerUnit: 0.01 }, 30), {
      water: 45,
      gas: 0.3,
    });
  });

  it('no consume gas si el envase no lo usa', () => {
    assert.deepEqual(calculateFillingConsumption({ capacityLiters: 20 }, 5), { water: 100, gas: 0 });
  });
});
