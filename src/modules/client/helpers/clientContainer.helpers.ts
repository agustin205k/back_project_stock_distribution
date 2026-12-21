import type { ContainerLossReason } from '../models/clientContainer.model';

/** Qué se le prestó al cliente: un envase o un producto (por ejemplo un dispenser). */
export type HeldItemKind = 'container' | 'product';

type Ref = { _id: unknown; name?: string } | string | null | undefined | unknown;

export interface ContainerRecord {
  container?: Ref;
  product?: Ref;
  delivered: number;
  returned: number;
  missing: number;
  missingReason?: ContainerLossReason | null;
  note?: string;
  createdAt: Date;
}

export interface HeldBalance {
  kind: HeldItemKind;
  itemId: string;
  name: string;
  /** Unidades que el cliente tiene y debe devolver. */
  held: number;
}

export interface HeldException {
  date: Date;
  kind: HeldItemKind;
  itemId: string;
  name: string;
  quantity: number;
  reason: ContainerLossReason | null;
  note?: string;
}

const DELETED_NAME: Record<HeldItemKind, string> = {
  container: 'Envase eliminado',
  product: 'Producto eliminado',
};

function refInfo(ref: Ref, kind: HeldItemKind): { id: string; name: string } {
  if (ref && typeof ref === 'object' && '_id' in ref) {
    const named = ref as { _id: unknown; name?: string };
    return { id: String(named._id), name: named.name ?? DELETED_NAME[kind] };
  }
  return { id: String(ref), name: DELETED_NAME[kind] };
}

/** Envase o producto del registro. */
export function recordItem(record: ContainerRecord): { kind: HeldItemKind; id: string; name: string } {
  const kind: HeldItemKind = record.product ? 'product' : 'container';
  return { kind, ...refInfo(kind === 'product' ? record.product : record.container, kind) };
}

/** Clave única de un envase o producto, para no mezclar ids de las dos colecciones. */
export function itemKey(kind: HeldItemKind, id: string): string {
  return `${kind}:${id}`;
}

/** Lo que tiene el cliente de cada envase y producto, y lo que no volvió, con su motivo. */
export function summarizeContainers(records: ContainerRecord[]) {
  const balances = new Map<string, HeldBalance>();
  const exceptions: HeldException[] = [];
  let lastVisitAt: Date | null = null;

  for (const record of records) {
    const { kind, id, name } = recordItem(record);
    const key = itemKey(kind, id);
    const balance = balances.get(key) ?? { kind, itemId: id, name, held: 0 };
    balance.held += record.delivered - record.returned - record.missing;
    balances.set(key, balance);

    if (record.missing > 0) {
      exceptions.push({
        date: record.createdAt,
        kind,
        itemId: id,
        name,
        quantity: record.missing,
        reason: record.missingReason ?? null,
        note: record.note,
      });
    }
    if (!lastVisitAt || record.createdAt > lastVisitAt) lastVisitAt = record.createdAt;
  }

  return {
    // Primero los envases y después los productos, cada grupo por nombre.
    balances: [...balances.values()]
      .filter((balance) => balance.held !== 0)
      .sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name)),
    // Las más recientes primero.
    exceptions: exceptions.reverse(),
    lastVisitAt,
  };
}

/** Cuántas unidades de cada envase y producto tiene el cliente, por `itemKey`. */
export function heldByItem(records: ContainerRecord[]): Map<string, number> {
  const held = new Map<string, number>();
  for (const record of records) {
    const { kind, id } = recordItem(record);
    const key = itemKey(kind, id);
    held.set(key, (held.get(key) ?? 0) + record.delivered - record.returned - record.missing);
  }
  return held;
}
