import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildStatement, mergeBalances } from './clientAccount.helpers';

const day = (n: number) => new Date(Date.UTC(2026, 11, n));

describe('buildStatement', () => {
  it('ordena por fecha y acumula el saldo de ventas, pagos y cargos', () => {
    const account = buildStatement(
      [
        { _id: 'v2', total: 500, paid: 500, createdAt: day(3) },
        { _id: 'v1', total: 1000, paid: 200, createdAt: day(1) },
      ],
      [
        { _id: 'm1', type: 'pago', amount: 300, createdAt: day(2) },
        { _id: 'm2', type: 'cargo', amount: 50, createdAt: day(4) },
      ],
    );
    assert.deepEqual(
      account.movements.map((line) => [line.id, line.balance]),
      [
        ['v1', 800],
        ['m1', 500],
        ['v2', 500],
        ['m2', 550],
      ],
    );
    assert.equal(account.total, 1550);
    assert.equal(account.paid, 1000);
    assert.equal(account.balance, 550);
  });

  it('no arrastra errores de decimales', () => {
    const sales = [0.1, 0.2].map((total, i) => ({ _id: i, total, paid: 0, createdAt: day(1) }));
    assert.equal(buildStatement(sales, []).balance, 0.3);
  });

  it('queda a favor del cliente si pagó de más', () => {
    const payment = { _id: 'm', type: 'pago' as const, amount: 100, createdAt: day(1) };
    assert.equal(buildStatement([], [payment]).balance, -100);
  });
});

describe('mergeBalances', () => {
  it('suma ventas y movimientos del mismo cliente', () => {
    const balances = mergeBalances(
      [{ client: 'a', balance: 800 }],
      [
        { client: 'a', balance: -300 },
        { client: 'b', balance: 50 },
      ],
    );
    assert.deepEqual([...balances], [['a', 500], ['b', 50]]);
  });
});
