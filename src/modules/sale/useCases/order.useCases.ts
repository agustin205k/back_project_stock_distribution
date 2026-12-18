import { NotFoundError } from '../../../shared/errors/app.error';
import type { OrderStatus } from '../../../shared/enums/orderStatus.enum';
import { orderService, type OrderData } from '../services/order.service';

export const orderUseCases = {
  create: (data: OrderData) => orderService.create(data),
  list: () => orderService.list(),

  async getById(id: string) {
    const order = await orderService.findById(id);
    if (!order) {
      throw new NotFoundError('Pedido no encontrado');
    }
    return order;
  },

  async updateStatus(id: string, status: OrderStatus) {
    const order = await orderService.updateStatus(id, status);
    if (!order) {
      throw new NotFoundError('Pedido no encontrado');
    }
    return order;
  },

  async updatePhone(id: string, customerPhone: string) {
    const order = await orderService.updatePhone(id, customerPhone);
    if (!order) {
      throw new NotFoundError('Pedido no encontrado');
    }
    return order;
  },

  async remove(id: string) {
    const order = await orderService.remove(id);
    if (!order) {
      throw new NotFoundError('Pedido no encontrado');
    }
    return order;
  },
};
