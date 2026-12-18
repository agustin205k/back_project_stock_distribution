import { dayRange } from '../../../shared/utils/day.util';
import { deliveryService } from '../../delivery/services/delivery.service';
import { saleService } from '../../sale/services/sale.service';
import { summarizeStops } from '../helpers/report.helpers';

export const reportUseCases = {
  /** Monitor del día de hoy, en hora de Argentina. */
  async getDaily() {
    const { day, from, to } = dayRange();
    const [sales, stops] = await Promise.all([
      saleService.summaryBetween(from, to),
      deliveryService.countStopsByStatus(from, to),
    ]);
    return { day, sales, deliveries: summarizeStops(stops) };
  },
};
