import { BadRequestError, ConflictError, NotFoundError } from '../../../shared/errors/app.error';
import { OrderStatus } from '../../../shared/enums/orderStatus.enum';
import { clientService } from '../../client/services/client.service';
import { deliveryService } from '../../delivery/services/delivery.service';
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

  /** Vincula un pedido (por ejemplo, de la tienda web) a un cliente, para poder sumarlo a un reparto. */
  async linkClient(id: string, clientId: string) {
    const order = await orderService.findById(id);
    if (!order) {
      throw new NotFoundError('Pedido no encontrado');
    }
    if (order.status === OrderStatus.ANULADO) {
      throw new BadRequestError('El pedido está anulado');
    }
    const client = await clientService.findById(clientId);
    if (!client || !client.active) {
      throw new BadRequestError('Cliente inexistente o inactivo');
    }
    if (await deliveryService.findActiveStopByOrder(id)) {
      throw new ConflictError('El pedido ya está en un reparto: sacalo antes de cambiar el cliente');
    }
    return orderService.setClient(id, clientId);
  },

  async remove(id: string) {
    const order = await orderService.remove(id);
    if (!order) {
      throw new NotFoundError('Pedido no encontrado');
    }
    return order;
  },
};
