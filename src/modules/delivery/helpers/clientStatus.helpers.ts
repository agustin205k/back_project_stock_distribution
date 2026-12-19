import { DeliveryStatus } from '../../../shared/enums/deliveryStatus.enum';

// Ventana (en días) con la que se consideran las visitas y los pedidos anteriores de un cliente.
export const LOOKBACK_DAYS = 14;

// Máximo de clientes que se pueden consultar en una sola llamada.
export const MAX_CLIENT_IDS = 200;

// Argentina no usa horario de verano: el día calendario se calcula con un desfase fijo de UTC-3.
const ARGENTINA_UTC_OFFSET_MS = -3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;

// Día calendario (AAAA-MM-DD) de una fecha, en hora de Argentina.
export const calendarDayKey = (date: Date): string =>
  new Date(date.getTime() + ARGENTINA_UTC_OFFSET_MS).toISOString().slice(0, 10);

// Fecha desde la cual se buscan visitas y pedidos anteriores.
export const lookbackStart = (now: Date = new Date(), days: number = LOOKBACK_DAYS): Date =>
  new Date(now.getTime() - days * DAY_MS);

// Una visita cuenta como «de otro día» cuando se hizo en una fecha distinta a la del reparto.
export const isVisitOnOtherDay = (visitedAt: Date, deliveryDate: Date): boolean =>
  calendarDayKey(visitedAt) !== calendarDayKey(deliveryDate);

// Deja solo la visita más reciente de cada cliente, de la más nueva a la más vieja.
export const latestVisitPerClient = <T extends { client: string; visitedAt: Date }>(visits: T[]): T[] => {
  const latest = new Map<string, T>();
  for (const visit of visits) {
    const current = latest.get(visit.client);
    if (!current || visit.visitedAt.getTime() > current.visitedAt.getTime()) {
      latest.set(visit.client, visit);
    }
  }
  return [...latest.values()].sort((a, b) => b.visitedAt.getTime() - a.visitedAt.getTime());
};

export interface ClientOrderSummary {
  client: string;
  count: number;
  lastOrderAt: Date;
}

// Agrupa pedidos por cliente: cantidad y fecha del último. Ignora los pedidos sin cliente.
export const summarizeOrdersByClient = (
  orders: { client?: { toString(): string } | null; createdAt: Date }[],
): ClientOrderSummary[] => {
  const byClient = new Map<string, ClientOrderSummary>();
  for (const order of orders) {
    if (!order.client) continue;
    const client = order.client.toString();
    const current = byClient.get(client);
    if (!current) {
      byClient.set(client, { client, count: 1, lastOrderAt: order.createdAt });
    } else {
      current.count += 1;
      if (order.createdAt.getTime() > current.lastOrderAt.getTime()) current.lastOrderAt = order.createdAt;
    }
  }
  return [...byClient.values()].sort((a, b) => b.lastOrderAt.getTime() - a.lastOrderAt.getTime());
};

// Solo se pueden agregar clientes a un reparto que todavía no terminó.
export const canAddStops = (status: DeliveryStatus): boolean =>
  status === DeliveryStatus.PLANIFICADO || status === DeliveryStatus.EN_RUTA;

// Interpreta el parámetro `clients` (ids separados por coma).
// - sin valor: devuelve `undefined` (se usan los clientes del reparto).
// - algún id inválido o demasiados ids: devuelve `null`.
export const parseClientIds = (raw: unknown): string[] | null | undefined => {
  if (raw === undefined || raw === '') return undefined;
  if (typeof raw !== 'string') return null;
  const ids = [...new Set(raw.split(',').map((id) => id.trim()).filter(Boolean))];
  if (ids.length === 0) return undefined;
  if (ids.length > MAX_CLIENT_IDS || ids.some((id) => !OBJECT_ID_PATTERN.test(id))) return null;
  return ids;
};
