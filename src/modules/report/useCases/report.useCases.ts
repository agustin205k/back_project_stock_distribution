import { dayRange } from '../../../shared/utils/day.util';
import { saleService } from '../../sale/services/sale.service';

export const reportUseCases = {
  /** Monitor del día de hoy, en hora de Argentina. */
  async getDaily() {
    const { day, from, to } = dayRange();
    const sales = await saleService.summaryBetween(from, to);
    return { day, sales };
  },
};
