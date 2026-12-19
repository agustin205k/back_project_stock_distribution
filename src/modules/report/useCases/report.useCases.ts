import { OrderStatus } from '../../../shared/enums/orderStatus.enum';
import { dayRange } from '../../../shared/utils/day.util';
import { deliveryService } from '../../delivery/services/delivery.service';
import { supplyService } from '../../inventory/services/inventory.service';
import { productService } from '../../product/services/product.service';
import { orderService } from '../../sale/services/order.service';
import { saleService } from '../../sale/services/sale.service';
import { summarizeStops } from '../helpers/report.helpers';

export const reportUseCases = {
  /** Monitor del día de hoy, en hora de Argentina. */
  async getDaily() {
    const { day, from, to } = dayRange();
    const [sales, stops, pendingOrders, products, supplies] = await Promise.all([
      saleService.summaryBetween(from, to),
      deliveryService.countStopsByStatus(from, to),
      orderService.countByStatus(OrderStatus.PENDIENTE),
      productService.listLowStock(),
      supplyService.listLowStock(),
    ]);
    return {
      day,
      sales,
      deliveries: summarizeStops(stops),
      // Los avisos son de ahora, no solo de hoy: un pedido de ayer sin confirmar también cuenta.
      alerts: { pendingOrders, lowStockProducts: products, lowStockSupplies: supplies },
    };
  },
};
