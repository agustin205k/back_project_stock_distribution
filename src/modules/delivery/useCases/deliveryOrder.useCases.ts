import { OrderStatus } from '../../../shared/enums/orderStatus.enum';
import { StopStatus } from '../../../shared/enums/stopStatus.enum';
import { BadRequestError, ConflictError, NotFoundError } from '../../../shared/errors/app.error';
import { orderService } from '../../sale/services/order.service';
import { canAddStops } from '../helpers/clientStatus.helpers';
import { deliveryService } from '../services/delivery.service';

const idOf = (value: unknown) => String((value as { _id?: unknown } | null)?._id ?? value);

interface StopLike {
  _id: unknown;
  order?: unknown;
  status: StopStatus;
}

export const deliveryOrderUseCases = {
  /**
   * Suma un pedido confirmado a un reparto. Si su cliente ya tiene una parada sin pedido en ese reparto,
   * el pedido se agrega a esa parada; si no, se crea una al final de la ruta.
   */
  async addOrder(deliveryId: string, orderId: string) {
    const delivery = await deliveryService.findById(deliveryId);
    if (!delivery) {
      throw new NotFoundError('Reparto no encontrado');
    }
    if (!canAddStops(delivery.status)) {
      throw new BadRequestError('Solo se pueden sumar pedidos a repartos planificados o en ruta');
    }

    const order = await orderService.findById(orderId);
    if (!order) {
      throw new NotFoundError('Pedido no encontrado');
    }
    if (order.status !== OrderStatus.CONFIRMADO) {
      throw new BadRequestError('Solo se pueden sumar pedidos confirmados');
    }
    if (!order.client) {
      throw new BadRequestError('El pedido no tiene cliente: vinculalo a un cliente antes de sumarlo');
    }
    if (await deliveryService.findActiveStopByOrder(orderId)) {
      throw new ConflictError('El pedido ya está en un reparto');
    }

    const clientId = idOf(order.client);
    const client = await deliveryService.findClientById(clientId);
    if (!client?.active) {
      throw new BadRequestError('El cliente del pedido no existe o está inactivo');
    }

    // Una parada por cliente en cada reparto.
    const stop = await deliveryService.findStopByClient(deliveryId, clientId);
    if (stop) {
      if (stop.order || stop.status === StopStatus.OMITIDO) {
        throw new ConflictError('El cliente ya está en este reparto con otro pedido o con la parada omitida');
      }
      return deliveryService.attachOrder(String(stop._id), orderId);
    }

    const last = await deliveryService.findLastStop(deliveryId);
    return deliveryService.createStop({
      delivery: deliveryId,
      client: clientId,
      order: orderId,
      orderIndex: last ? last.orderIndex + 1 : 0,
    });
  },

  /** Una parada omitida no vuelve a la ruta si su pedido ya está en otro reparto. */
  async assertCanReactivate(stop: StopLike, status: StopStatus) {
    if (!stop.order || stop.status !== StopStatus.OMITIDO || status === StopStatus.OMITIDO) return;
    if (await deliveryService.findActiveStopByOrder(idOf(stop.order), idOf(stop))) {
      throw new ConflictError('El pedido de esta parada ya está en otro reparto');
    }
  },
};
