import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';
import { transferAliasService } from '../services/transferAlias.service';
import { transferAliasUseCases } from './transferAlias.useCases';

afterEach(() => mock.restoreAll());

test('junta ventas y deudas cobradas del mismo alias y día', async () => {
  const income = (rows: unknown) => (async () => rows) as never;
  mock.method(transferAliasService, 'salesIncome', income([
    { alias: 'azahares.mp', date: '2026-12-21', total: 5000, count: 2 },
    { alias: null, date: '2026-12-22', total: 900, count: 1 },
  ]));
  mock.method(transferAliasService, 'paymentsIncome', income([
    { alias: 'azahares.mp', date: '2026-12-21', total: 1500, count: 1 },
    { alias: 'azahares.mp', date: '2026-12-22', total: 700, count: 1 },
  ]));

  const rows = await transferAliasUseCases.income('2026-12-21', '2026-12-22');

  assert.equal(rows.length, 3);
  assert.deepEqual(rows.find((row) => row.date === '2026-12-21'), {
    alias: 'azahares.mp', date: '2026-12-21', total: 6500, count: 3,
  });
});
