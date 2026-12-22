import type { ProductData } from '../services/product.service';

const EDITABLE_FIELDS = [
  'name',
  'category',
  'price',
  'cost',
  'stock',
  'minStock',
  'container',
  'visibleInStore',
  'active',
  'asset',
] as const satisfies ReadonlyArray<keyof ProductData>;

/**
 * Se queda solo con los campos editables del producto, para que el body
 * no pueda pisar datos internos como el historial de precios.
 */
export function pickProductFields(body: Record<string, unknown>): Partial<ProductData> {
  const data: Record<string, unknown> = {};
  for (const field of EDITABLE_FIELDS) {
    if (body[field] !== undefined) {
      data[field] = body[field];
    }
  }
  // Un dibujo vacío significa "sin dibujo".
  if (data.asset !== undefined) {
    data.asset = data.asset || null;
  }
  return data as Partial<ProductData>;
}

/** Indica si el nuevo precio es distinto del actual (redondeado a centavos). */
export function priceChanged(current: number, next: number | undefined): next is number {
  if (next === undefined) return false;
  return Math.round(current * 100) !== Math.round(next * 100);
}
