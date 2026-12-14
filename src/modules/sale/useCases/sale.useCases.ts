import { NotFoundError } from '../../../shared/errors/app.error';
import { saleService, type SaleData } from '../services/sale.service';

export const saleUseCases = {
  create: (data: SaleData) => saleService.create(data),
  list: () => saleService.list(),

  async getById(id: string) {
    const sale = await saleService.findById(id);
    if (!sale) {
      throw new NotFoundError('Venta no encontrada');
    }
    return sale;
  },
};
