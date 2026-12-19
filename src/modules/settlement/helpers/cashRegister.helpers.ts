import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';

/** Datos de la venta que usa la caja. Las ventas guardan sus importes en pesos. */
export interface RegisterSale {
  total: number;
  paid: number;
  paymentMethod: PaymentMethod;
}

export const toCents = (pesos: number) => Math.round(pesos * 100);

/**
 * Suma las ventas por medio de cobro. Lo pagado va a efectivo o transferencia
 * y lo que faltó pagar, a fiado.
 */
export function calculateSaleTotals(sales: RegisterSale[]) {
  let cashTotalCents = 0;
  let transferTotalCents = 0;
  let fiadoTotalCents = 0;
  for (const sale of sales) {
    const paid = toCents(sale.paid);
    if (sale.paymentMethod === PaymentMethod.TRANSFERENCIA) transferTotalCents += paid;
    else cashTotalCents += paid;
    fiadoTotalCents += Math.max(0, toCents(sale.total) - paid);
  }
  return {
    cashTotalCents,
    transferTotalCents,
    fiadoTotalCents,
    totalCents: cashTotalCents + transferTotalCents + fiadoTotalCents,
  };
}

export interface CashFlow {
  openingCashCents: number;
  cashTotalCents: number;
  clientPaymentsCents: number;
  supplierPaymentsCents: number;
  expensesCents: number;
}

/** Efectivo que tiene que haber: lo inicial más lo que entró, menos lo que salió. */
export function calculateExpectedCash(flow: CashFlow): number {
  return (
    flow.openingCashCents +
    flow.cashTotalCents +
    flow.clientPaymentsCents -
    flow.supplierPaymentsCents -
    flow.expensesCents
  );
}
