import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildTruckReturns, countRegisteredUnits } from './truckReturn.helpers';

const containers = [
  { id: 'a', name: 'Bidón 20 L', truckStock: 30 },
  { id: 'b', name: 'Sifón', truckStock: 0 },
];

describe('buildTruckReturns', () => {
  it('vendidos = cargados - llenos devueltos, y marca lo que no tiene venta', () => {
    const [line] = buildTruckReturns(
      containers,
      [{ container: 'a', full: 10, empty: 15 }],
      new Map([['a', 18]]),
    );
    assert.equal(line.sold, 20);
    assert.equal(line.missing, 2);
  });

  it('acepta vacíos de un envase que no se cargó', () => {
    const lines = buildTruckReturns(
      containers,
      [
        { container: 'a', full: 30, empty: 0 },
        { container: 'b', full: 0, empty: 4 },
      ],
      new Map(),
    );
    assert.equal(lines[1].returnedEmpty, 4);
  });

  it('rechaza si falta contar un envase cargado', () => {
    assert.throws(() => buildTruckReturns(containers, [], new Map()), /Falta contar/);
  });

  it('rechaza si vuelven más llenos que los cargados', () => {
    const inputs = [{ container: 'a', full: 31, empty: 0 }];
    assert.throws(() => buildTruckReturns(containers, inputs, new Map()), /más llenos/);
  });

  it('rechaza un envase repetido', () => {
    const input = { container: 'a', full: 1, empty: 0 };
    assert.throws(() => buildTruckReturns(containers, [input, input], new Map()), /repetido/);
  });
});

describe('countRegisteredUnits', () => {
  it('suma por envase e ignora productos sin envase', () => {
    const sales = [
      { items: [{ product: 'p1', quantity: 3 }, { product: 'p2', quantity: 1 }] },
      { items: [{ product: 'p1', quantity: 2 }] },
    ];
    assert.deepEqual([...countRegisteredUnits(sales, new Map([['p1', 'a']]))], [['a', 5]]);
  });
});
