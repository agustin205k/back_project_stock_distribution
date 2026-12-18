export interface MovementTotal {
  type: 'cargo' | 'pago';
  totalCents: number;
}

export interface SupplierAccount {
  purchasedCents: number;
  paidCents: number;
  /** Positivo: se le debe al proveedor. Negativo: saldo a favor. */
  balanceCents: number;
}

/** El saldo siempre sale de sumar los movimientos, nunca se guarda aparte. */
export function calculateSupplierAccount(totals: MovementTotal[]): SupplierAccount {
  const sum = (type: MovementTotal['type']) =>
    totals.filter((t) => t.type === type).reduce((total, t) => total + t.totalCents, 0);
  const purchasedCents = sum('cargo');
  const paidCents = sum('pago');
  return { purchasedCents, paidCents, balanceCents: purchasedCents - paidCents };
}
