import { ConflictError, NotFoundError } from '../../../shared/errors/app.error';
import { buildSaleAmounts, isSameSale } from '../helpers/sale.helpers';
import { saleService, type SaleData } from '../services/sale.service';

export type CreateSaleInput = Omit<SaleData, 'total'> & { total?: number };

const isDuplicateKey = (error: unknown) =>
  typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;

/** Guarda la venta una sola vez por clave: un reenvío devuelve la que ya estaba. */
async function createOnce(data: SaleData, requestId: string) {
  const findPrevious = async () => {
    const previous = await saleService.findByRequestId(requestId);
    if (previous && !isSameSale(previous, data)) {
      throw new ConflictError('Esa solicitud ya se usó para otra venta');
    }
    return previous;
  };

  const previous = await findPrevious();
  if (previous) return previous;

  try {
    return await saleService.create(data);
  } catch (error) {
    // Dos envíos a la vez: el índice único frenó el segundo.
    const saved = isDuplicateKey(error) ? await findPrevious() : null;
    if (saved) return saved;
    throw error;
  }
}

export const saleUseCases = {
  /** Registra la boleta con el total calculado desde sus productos. */
  create({ total: _ignoredTotal, paid, paymentMethod, ...data }: CreateSaleInput) {
    const amounts = buildSaleAmounts(data.items, paymentMethod, paid);
    const sale = { ...data, ...amounts };
    return data.requestId ? createOnce(sale, data.requestId) : saleService.create(sale);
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
