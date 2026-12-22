/** Datos de la venta que usa la caja. Las ventas guardan sus importes en pesos. */
export interface RegisterSale {
  total: number;
  initialPayment: number;
  paymentMethod?: 'efectivo' | 'transferencia' | 'fiado';
}

export const toCents = (pesos: number) => Math.round(pesos * 100);

/**
 * Suma las ventas por medio de cobro. Lo que faltó pagar va a fiado. El
 * adelanto de una venta fiada no guarda su medio de pago: se toma como efectivo.
 */
export function calculateSaleTotals(sales: RegisterSale[]) {
  let cashTotalCents = 0;
  let transferTotalCents = 0;
  let fiadoTotalCents = 0;
  for (const sale of sales) {
    const paid = toCents(sale.initialPayment);
    if (sale.paymentMethod === 'transferencia') transferTotalCents += paid;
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
