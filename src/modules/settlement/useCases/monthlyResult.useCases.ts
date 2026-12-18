import { currentMonth, monthRange } from '../../../shared/utils/month.util';
import { saleService } from '../../sale/services/sale.service';
import { toCents } from '../helpers/cashRegister.helpers';
import { expenseService } from '../services/expense.service';
import { purchaseService } from '../services/purchase.service';

export const monthlyResultUseCases = {
  /**
   * Ganancia o pérdida del mes: vendido - comprado - gastos.
   * Los pagos a proveedores no se restan: ya cuentan como compra.
   */
  async get(month = currentMonth()) {
    const { from, to } = monthRange(month);
    const [sold, purchasesCents, expensesCents] = await Promise.all([
      saleService.totalBetween(from, to),
      purchaseService.totalCentsBetween(from, to),
      expenseService.totalCentsBetween(from, to),
    ]);
    const soldCents = toCents(sold);
    return {
      month,
      soldCents,
      purchasesCents,
      expensesCents,
      resultCents: soldCents - purchasesCents - expensesCents,
    };
  },
};
