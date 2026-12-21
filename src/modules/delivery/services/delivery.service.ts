import type { Types } from 'mongoose';
import { Client } from '../../client/models/client.model';
import { OrderStatus } from '../../../shared/enums/orderStatus.enum';
import { Order } from '../../sale/models/order.model';
import type { DeliveryStatus } from '../../../shared/enums/deliveryStatus.enum';
import { StopStatus } from '../../../shared/enums/stopStatus.enum';
import { Delivery } from '../models/delivery.model';
import { DeliveryStop } from '../models/deliveryStop.model';
import { GpsPosition } from '../models/gpsPosition.model';
import { COMPLETED_VISIT_STATUSES } from '../helpers/visit.helpers';
import { buildStopStatusUpdate } from '../helpers/visit.helpers';

export interface DeliveryData {
  driver?: Types.ObjectId | string | null;
  date?: Date;
  status?: DeliveryStatus;
  vehicle?: string;
  notes?: string;
}

export interface StopData {
  delivery: Types.ObjectId | string;
  client: Types.ObjectId | string;
  order?: Types.ObjectId | string | null;
  status?: StopStatus;
  orderIndex?: number;
  notes?: string;
}

export const deliveryService = {
  create: (data: DeliveryData) => Delivery.create(data),
  list: (filter: Record<string, unknown> = {}) =>
    Delivery.find(filter).populate('driver', 'name email').sort({ date: -1 }),
  findById: (id: string) => Delivery.findById(id),
  updateStatus: (id: string, status: DeliveryStatus, distanceKm?: number) => {
    const update: { status: DeliveryStatus; distanceKm?: number } = { status };
    if (typeof distanceKm === 'number') update.distanceKm = distanceKm;
    return Delivery.findByIdAndUpdate(id, update, { returnDocument: 'after', runValidators: true });
  },

  /** Cantidad de paradas por estado de los repartos con fecha entre `from` y `to` (excluido). */
  async countStopsByStatus(from: Date, to: Date) {
    const deliveries = await Delivery.distinct('_id', { date: { $gte: from, $lt: to } });
    return DeliveryStop.aggregate<{ status: StopStatus; count: number }>([
      { $match: { delivery: { $in: deliveries } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]);
  },

  createStop: (data: StopData) => DeliveryStop.create(data),
  findClientById: (clientId: string) => Client.findById(clientId),
  findStopByClient: (deliveryId: string, clientId: string) =>
    DeliveryStop.findOne({ delivery: deliveryId, client: clientId }),
  findLastStop: (deliveryId: string) => DeliveryStop.findOne({ delivery: deliveryId }).sort({ orderIndex: -1 }),
  listStops: (deliveryId: string) =>
    DeliveryStop.find({ delivery: deliveryId }).populate('client').sort({ orderIndex: 1 }),
  // Paradas completadas (visitado o no compró) de los clientes dados, en otros repartos y desde `since`.
  findCompletedStops: (clientIds: string[], excludeDeliveryId: string, since: Date) =>
    DeliveryStop.find({
      client: { $in: clientIds },
      delivery: { $ne: excludeDeliveryId },
      status: { $in: COMPLETED_VISIT_STATUSES },
      visitedAt: { $gte: since },
    }).sort({ visitedAt: -1 }),
  // Pedidos vinculados a un cliente (no anulados) desde `since`. Solo lectura: no modifica el módulo de ventas.
  findOrdersByClients: (clientIds: string[], since: Date) =>
    Order.find({ client: { $in: clientIds }, status: { $ne: OrderStatus.ANULADO }, createdAt: { $gte: since } })
      .select("client createdAt")
      .lean<{ client: unknown; createdAt: Date }[]>(),
  findStopById: (stopId: string) => DeliveryStop.findById(stopId),
  updateStopStatus: (stopId: string, status: StopStatus) =>
    DeliveryStop.findByIdAndUpdate(
      stopId,
      buildStopStatusUpdate(status),
      { returnDocument: 'after', runValidators: true },
    ),
  /** Parada de un pedido que sigue en la ruta (no omitida), sin contar `exceptStop`. */
  findActiveStopByOrder: (orderId: string, exceptStop?: string) =>
    DeliveryStop.findOne({
      order: orderId,
      status: { $ne: StopStatus.OMITIDO },
      ...(exceptStop ? { _id: { $ne: exceptStop } } : {}),
    }),
  attachOrder: (stopId: string, orderId: string) =>
    DeliveryStop.findByIdAndUpdate(stopId, { order: orderId }, { returnDocument: 'after', runValidators: true }),

  addPosition: (delivery: string, lat: number, lng: number, speed: number | null) =>
    GpsPosition.create({ delivery, lat, lng, speed }),
  listPositions: (deliveryId: string, limit: number) =>
    GpsPosition.find({ delivery: deliveryId }).sort({ at: 1 }).limit(limit),
  findLatestPosition: (deliveryId: string) =>
    GpsPosition.findOne({ delivery: deliveryId }).sort({ at: -1 }).select("lat lng speed at"),
  listAllPositions: (deliveryId: string) => GpsPosition.find({ delivery: deliveryId }).sort({ at: 1 }),
};
