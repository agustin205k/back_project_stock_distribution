import { NotFoundError } from '../../../shared/errors/app.error';
import { buildSaleAmounts } from '../helpers/sale.helpers';
import { saleService, type SaleData } from '../services/sale.service';

export type CreateSaleInput = Omit<SaleData, 'total'> & { total?: number };

export const saleUseCases = {
  /** Registra la boleta con el total calculado desde sus productos. */
  create({ total: _ignoredTotal, paid, paymentMethod, ...data }: CreateSaleInput) {
    const amounts = buildSaleAmounts(data.items, paymentMethod, paid);
    return saleService.create({ ...data, ...amounts });
  },

  list: () => saleService.list(),

  async getById(id: string) {
    const sale = await saleService.findById(id);
    if (!sale) {
      throw new NotFoundError('Venta no encontrada');
    }
    return sale;
  },
};
