import type { SupplierData } from '../services/supplier.service';

const EDITABLE_FIELDS = [
  'name',
  'contactName',
  'phone',
  'email',
  'address',
  'productsSupplied',
  'isActive',
] as const satisfies ReadonlyArray<keyof SupplierData>;

/** Se queda solo con los campos editables del proveedor. */
export function pickSupplierFields(body: Record<string, unknown>): Partial<SupplierData> {
  const data: Record<string, unknown> = {};
  for (const field of EDITABLE_FIELDS) {
    if (body[field] !== undefined) {
      data[field] = body[field];
    }
  }
  return data as Partial<SupplierData>;
}
