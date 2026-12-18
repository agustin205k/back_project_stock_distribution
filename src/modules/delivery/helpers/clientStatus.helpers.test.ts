import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DeliveryStatus } from '../../../shared/enums/deliveryStatus.enum';
import {
  calendarDayKey,
  canAddStops,
  isVisitOnOtherDay,
  latestVisitPerClient,
  LOOKBACK_DAYS,
  lookbackStart,
  MAX_CLIENT_IDS,
  parseClientIds,
  summarizeOrdersByClient,
} from './clientStatus.helpers';

const ID_A = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const ID_B = 'bbbbbbbbbbbbbbbbbbbbbbbb';

describe('calendarDayKey', () => {
  it('uses the Argentina calendar day (UTC-3), not the UTC day', () => {
    assert.equal(calendarDayKey(new Date('2026-12-16T02:30:00.000Z')), '2026-12-15');
    assert.equal(calendarDayKey(new Date('2026-12-16T03:00:00.000Z')), '2026-12-16');
    assert.equal(calendarDayKey(new Date('2026-12-16T23:59:00.000Z')), '2026-12-16');
  });
});

describe('lookbackStart', () => {
  it('goes back 14 days by default', () => {
    assert.equal(LOOKBACK_DAYS, 14);
    const now = new Date('2026-12-18T12:00:00.000Z');
    assert.equal(lookbackStart(now).toISOString(), '2026-12-04T12:00:00.000Z');
  });

  it('accepts a custom number of days', () => {
    const now = new Date('2026-12-18T12:00:00.000Z');
    assert.equal(lookbackStart(now, 1).toISOString(), '2026-12-17T12:00:00.000Z');
  });
});

describe('isVisitOnOtherDay', () => {
  const deliveryDate = new Date('2026-12-18T14:00:00.000Z');

  it('is false for a visit made on the same calendar day as the delivery', () => {
    assert.equal(isVisitOnOtherDay(new Date('2026-12-18T20:00:00.000Z'), deliveryDate), false);
  });

  it('is true for a visit made on a different day', () => {
    assert.equal(isVisitOnOtherDay(new Date('2026-12-16T15:00:00.000Z'), deliveryDate), true);
  });

  it('treats late-night visits by the local day, not the UTC day', () => {
    // 01:00 UTC del 19/12 sigue siendo 18/12 en Argentina.
    assert.equal(isVisitOnOtherDay(new Date('2026-12-19T01:00:00.000Z'), deliveryDate), false);
  });
});

describe('latestVisitPerClient', () => {
  it('keeps only the most recent visit of each client, newest first', () => {
    const visits = [
      { client: ID_A, visitedAt: new Date('2026-12-10T10:00:00.000Z') },
      { client: ID_B, visitedAt: new Date('2026-12-15T10:00:00.000Z') },
      { client: ID_A, visitedAt: new Date('2026-12-12T10:00:00.000Z') },
    ];
    assert.deepEqual(latestVisitPerClient(visits), [visits[1], visits[2]]);
  });

  it('returns an empty list when there are no visits', () => {
    assert.deepEqual(latestVisitPerClient([]), []);
  });
});

describe('summarizeOrdersByClient', () => {
  it('counts orders per client and keeps the date of the latest one', () => {
    const orders = [
      { client: ID_A, createdAt: new Date('2026-12-10T10:00:00.000Z') },
      { client: ID_B, createdAt: new Date('2026-12-17T10:00:00.000Z') },
      { client: ID_A, createdAt: new Date('2026-12-14T10:00:00.000Z') },
    ];
    assert.deepEqual(summarizeOrdersByClient(orders), [
      { client: ID_B, count: 1, lastOrderAt: new Date('2026-12-17T10:00:00.000Z') },
      { client: ID_A, count: 2, lastOrderAt: new Date('2026-12-14T10:00:00.000Z') },
    ]);
  });

  it('ignores orders that are not linked to a client (public store orders)', () => {
    const orders = [
      { client: null, createdAt: new Date('2026-12-10T10:00:00.000Z') },
      { createdAt: new Date('2026-12-11T10:00:00.000Z') },
    ];
    assert.deepEqual(summarizeOrdersByClient(orders), []);
  });
});

describe('canAddStops', () => {
  it('allows planned and in-route deliveries', () => {
    assert.equal(canAddStops(DeliveryStatus.PLANIFICADO), true);
    assert.equal(canAddStops(DeliveryStatus.EN_RUTA), true);
  });

  it('rejects finished and settled deliveries', () => {
    assert.equal(canAddStops(DeliveryStatus.FINALIZADO), false);
    assert.equal(canAddStops(DeliveryStatus.RENDIDO), false);
  });
});

describe('parseClientIds', () => {
  it('returns undefined when the parameter is missing or empty', () => {
    assert.equal(parseClientIds(undefined), undefined);
    assert.equal(parseClientIds(''), undefined);
    assert.equal(parseClientIds(' , '), undefined);
  });

  it('splits, trims and removes duplicated ids', () => {
    assert.deepEqual(parseClientIds(`${ID_A}, ${ID_B},${ID_A}`), [ID_A, ID_B]);
  });

  it('returns null for invalid ids or non-string values', () => {
    assert.equal(parseClientIds(`${ID_A},no-es-un-id`), null);
    assert.equal(parseClientIds([ID_A]), null);
  });

  it('returns null when there are too many ids', () => {
    const many = Array.from({ length: MAX_CLIENT_IDS + 1 }, (_, i) => i.toString(16).padStart(24, '0'));
    assert.equal(parseClientIds(many.join(',')), null);
  });
});
