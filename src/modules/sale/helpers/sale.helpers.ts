import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { BadRequestError } from '../../../shared/errors/app.error';

export interface SaleItemInput {
  quantity: number;
  price: number;
}

export interface SaleAmounts {
  total: number;
  paid: number;
  paymentMethod: PaymentMethod;
}

export interface ComparableSale {
  client: unknown;
  items: Array<{ product: unknown; quantity: number; price: number }>;
  total: number;
  paid?: number;
  paymentMethod?: PaymentMethod;
  note?: string;
  createdBy?: unknown;
}

/** Indica si dos ventas tienen el mismo contenido, para reconocer un reenvío. */
export function isSameSale(a: ComparableSale, b: ComparableSale): boolean {
  const signature = (sale: ComparableSale) =>
    JSON.stringify([
      String(sale.client),
      sale.items.map((item) => [String(item.product), item.quantity, item.price]),
      sale.total,
      sale.paid,
      sale.paymentMethod,
      (sale.note ?? '').trim(),
      String(sale.createdBy ?? ''),
    ]);
  return signature(a) === signature(b);
}

/** Redondea a centavos para evitar errores de coma flotante (0.1 + 0.2). */
const toCents = (value: number) => Math.round(value * 100);
const fromCents = (cents: number) => cents / 100;

/**
 * Calcula los importes de una boleta (venta) a partir de sus productos.
 *
 * - El total siempre sale de los productos: no se confía en el que manda el cliente.
 * - Si no se informa lo cobrado, efectivo y transferencia se toman como cobrados
 *   completos y el fiado como no cobrado (va a la cuenta corriente).
 * - Lo cobrado no puede ser negativo ni superar el total.
 */
export function buildSaleAmounts(
  items: SaleItemInput[],
  paymentMethod: PaymentMethod = PaymentMethod.EFECTIVO,
  paid?: number,
): SaleAmounts {
  if (!Array.isArray(items) || items.length === 0) {
    throw new BadRequestError('La venta debe tener al menos un producto');
  }

  let totalCents = 0;
  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      throw new BadRequestError('La cantidad de cada producto debe ser un entero mayor a 0');
    }
    if (!Number.isFinite(item.price) || item.price < 0) {
      throw new BadRequestError('El precio de cada producto debe ser mayor o igual a 0');
    }
    totalCents += toCents(item.price) * item.quantity;
  }

  const paidCents =
    paid === undefined || paid === null
      ? paymentMethod === PaymentMethod.FIADO
        ? 0
        : totalCents
      : toCents(paid);

  if (!Number.isFinite(paidCents) || paidCents < 0) {
    throw new BadRequestError('El importe cobrado no puede ser negativo');
  }
  if (paidCents > totalCents) {
    throw new BadRequestError('El importe cobrado no puede superar el total de la venta');
  }

  return { total: fromCents(totalCents), paid: fromCents(paidCents), paymentMethod };
}
