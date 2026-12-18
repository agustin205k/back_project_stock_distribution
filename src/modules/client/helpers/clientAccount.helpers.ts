import type { ClientMovementType, ClientPaymentMethod } from '../models/clientMovement.model';

export interface AccountSale {
  _id: unknown;
  total: number;
  paid: number;
  createdAt: Date;
  note?: string;
}

export interface AccountManualMovement {
  _id: unknown;
  type: ClientMovementType;
  amount: number;
  createdAt: Date;
  paymentMethod?: ClientPaymentMethod;
  note?: string;
}

export interface StatementLine {
  id: string;
  source: 'venta' | 'movimiento';
  date: Date;
  /** Lo que suma a la deuda. */
  total: number;
  /** Lo que pagó el cliente. */
  paid: number;
  /** Saldo después de esta línea. */
  balance: number;
  paymentMethod?: ClientPaymentMethod;
  note?: string;
}

/** Redondea a centavos: en JavaScript 0.1 + 0.2 no da 0.3. */
export const roundMoney = (value: number) => Math.round(value * 100) / 100;

/**
 * Resumen de la cuenta, de lo más viejo a lo más nuevo, con el saldo acumulado.
 * Saldo positivo: el cliente debe. Negativo: tiene plata a favor.
 */
export function buildStatement(sales: AccountSale[], movements: AccountManualMovement[]) {
  const lines: Array<Omit<StatementLine, 'balance'>> = [
    ...sales.map((sale) => ({
      id: String(sale._id),
      source: 'venta' as const,
      date: sale.createdAt,
      total: sale.total,
      paid: sale.paid,
      note: sale.note,
    })),
    ...movements.map((movement) => ({
      id: String(movement._id),
      source: 'movimiento' as const,
      date: movement.createdAt,
      total: movement.type === 'cargo' ? movement.amount : 0,
      paid: movement.type === 'pago' ? movement.amount : 0,
      paymentMethod: movement.paymentMethod,
      note: movement.note,
    })),
  ];
  lines.sort((a, b) => a.date.getTime() - b.date.getTime());

  let total = 0;
  let paid = 0;
  const statement: StatementLine[] = lines.map((line) => {
    total = roundMoney(total + line.total);
    paid = roundMoney(paid + line.paid);
    return { ...line, balance: roundMoney(total - paid) };
  });
  return { total, paid, balance: roundMoney(total - paid), movements: statement };
}

export interface ClientBalance {
  client: unknown;
  balance: number;
}

/** Junta los saldos de ventas y de movimientos en un solo saldo por cliente. */
export function mergeBalances(...groups: ClientBalance[][]): Map<string, number> {
  const balances = new Map<string, number>();
  for (const { client, balance } of groups.flat()) {
    const id = String(client);
    balances.set(id, roundMoney((balances.get(id) ?? 0) + balance));
  }
  return balances;
}
